import { type ClientOrder, Prisma, type Product } from "@prisma/client";
import type { CartItems, CartItemType } from "@/app/[locale]/cart/types";
import { isCartCustomProduct } from "@/app/[locale]/cart/utils";
import { getBreakdown, isShippingFree, type PriceBreakdown } from "./pricing";
import prisma from "./prisma";
import {
  type CustomProduct,
  customProductFactory,
  getProductMaxQuantity,
  isCustomProductWithComponents,
  type WithComponents,
} from "./productUtils";

export type ResolvedItem = CartItemType<Product | CustomProduct<WithComponents>>;

export type Customer = {
  email: string;
  name: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zip: string;
};

type OrderProduct = Pick<Product, "id" | "name" | "price" | "image" | "quantity">;

// Read the cart's products from the database. Unavailable items are dropped and
// quantities are limited to what is in stock.
export async function resolveCart(cart: CartItems): Promise<ResolvedItem[]> {
  const items = await Promise.all(
    cart.map(async ({ product, quantity }): Promise<ResolvedItem | null> => {
      const resolved = isCartCustomProduct(product)
        ? await findCustomProduct(product)
        : await prisma.product.findFirst({
            where: { id: product.id, quantity: { gt: 0 } },
          });
      if (!resolved) return null;
      const wanted = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
      return {
        product: resolved,
        quantity: Math.min(wanted, getProductMaxQuantity(resolved)),
      };
    }),
  );
  return items.filter((item): item is ResolvedItem => item !== null);
}

async function findCustomProduct(product: {
  id: string;
  material_id: string;
  hardware_id: string;
}) {
  const [material, hardware] = await Promise.all([
    prisma.material.findFirst({ where: { id: product.material_id, enabled: true } }),
    prisma.hardware.findFirst({ where: { id: product.hardware_id, enabled: true } }),
  ]);
  if (!material || !hardware) return null;
  return { ...customProductFactory(material, hardware), id: product.id };
}

export async function prepareCheckout(cart: CartItems, shippingId: string) {
  if (!Array.isArray(cart) || cart.length === 0) throw new Error("cart_is_empty");

  const items = await resolveCart(cart);
  const inSync =
    items.length === cart.length &&
    items.every(
      (item, i) =>
        item.product.id === cart[i].product.id && item.quantity === cart[i].quantity,
    );
  if (!inSync) throw new Error("cart_out_of_sync");

  const shipping = await prisma.shipping.findUnique({ where: { id: shippingId } });
  if (!shipping) throw new Error("shipping_invalid");

  const breakdown = getBreakdown(
    items.map(({ product, quantity }) => ({ price: product.price, quantity })),
    shipping.price,
  );
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  if (shipping.price === 0 && !isShippingFree(totalQuantity, breakdown.subtotal))
    throw new Error("shipping_invalid");

  return { items, breakdown };
}

// Save the session and take its products out of stock until it completes or expires
export async function reserveCheckout(params: {
  sid: string;
  expiresAt: Date;
  userId?: string;
  items: ResolvedItem[];
  breakdown: PriceBreakdown;
}) {
  const { sid, expiresAt, userId, items, breakdown } = params;
  const products: OrderProduct[] = [];
  const customProducts: CustomProduct<WithComponents>[] = [];
  for (const { product, quantity } of items) {
    if (isCustomProductWithComponents(product))
      customProducts.push({ ...product, quantity });
    else {
      const { id, name, price, image } = product;
      products.push({ id, name, price, image, quantity });
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const { id, quantity } of products) {
      const { count } = await tx.product.updateMany({
        where: { id, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });
      if (count === 0) throw new Error("cart_out_of_sync");
    }
    await tx.checkoutSession.create({
      data: {
        sid,
        expires_at: expiresAt,
        user_id: userId,
        amount: breakdown.total,
        tax: getTax(breakdown),
        shipping: breakdown.shipping,
        products,
        custom_products: customProducts,
      },
    });
  });
}

const getTax = ({ tps, tvq }: PriceBreakdown) => Math.round((tps + tvq) * 100) / 100;

// Put reserved products back in stock. Safe to call more than once.
export async function releaseCheckout(sid: string) {
  await prisma.$transaction(async (tx) => {
    const session = await tx.checkoutSession.findUnique({ where: { sid } });
    const { count } = await tx.checkoutSession.deleteMany({
      where: { sid, status: "ongoing" },
    });
    if (!session || count === 0) return;
    for (const { id, quantity } of session.products as OrderProduct[]) {
      await tx.product.updateMany({
        where: { id },
        data: { quantity: { increment: quantity } },
      });
    }
  });
}

// Create the order for a paid session. Stripe can send the same event more than
// once, so a session that is already completed returns its existing order.
export async function completeCheckout(
  sid: string,
  customer: Customer,
): Promise<ClientOrder> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.checkoutSession.updateMany({
      where: { sid, status: "ongoing" },
      data: { status: "completed" },
    });
    if (count === 0)
      return tx.clientOrder.findUniqueOrThrow({ where: { checkout_sid: sid } });

    const session = await tx.checkoutSession.findUniqueOrThrow({ where: { sid } });
    const customProducts =
      session.custom_products as unknown as CustomProduct<WithComponents>[];
    for (const { material_id, hardware_id, quantity } of customProducts) {
      const data = { quantity: { decrement: quantity } };
      await tx.material.updateMany({ where: { id: material_id }, data });
      await tx.hardware.updateMany({ where: { id: hardware_id }, data });
    }
    return tx.clientOrder.create({
      data: {
        checkout_sid: sid,
        user_id: session.user_id,
        payer_email: customer.email.toLowerCase(),
        payer_name: customer.name,
        address_street: customer.street,
        address_city: customer.city,
        address_state: customer.state,
        address_country: customer.country,
        address_zip: customer.zip,
        amount: session.amount,
        tax: session.tax,
        shipping: session.shipping,
        products: session.products ?? Prisma.JsonNull,
        custom_products: session.custom_products ?? Prisma.JsonNull,
      },
    });
  });
}
