import { afterAll, beforeEach, expect, test } from "bun:test";
import {
  completeCheckout,
  prepareCheckout,
  releaseCheckout,
  reserveCheckout,
} from "@/lib/checkout";
import prisma from "@/lib/prisma";

// These tests erase the database, so they only accept a local one
const host = new URL(process.env.DATABASE_URL ?? "postgresql://unset").hostname;
if (host !== "localhost") throw new Error("Tests need a local DATABASE_URL");

const customer = {
  email: "Client@Example.com",
  name: "Client",
  street: "1 rue Principale",
  city: "Gatineau",
  state: "QC",
  country: "CA",
  zip: "J8X 1A1",
};

let product: { id: string };
let material: { id: string };
let hardware: { id: string };
let paid: { id: string };
let free: { id: string };

beforeEach(async () => {
  await prisma.checkoutSession.deleteMany();
  await prisma.clientOrder.deleteMany();
  await prisma.product.deleteMany();
  await prisma.material.deleteMany();
  await prisma.hardware.deleteMany();
  await prisma.shipping.deleteMany();
  product = await prisma.product.create({
    data: { name: "Stylo", price: 40, quantity: 1, image: "/p" },
  });
  material = await prisma.material.create({
    data: {
      name: "Pin",
      nature: "bois",
      origin: "Québec",
      type: "Conifère",
      price: 7.99,
      quantity: 5,
      image: "/m",
    },
  });
  hardware = await prisma.hardware.create({
    data: { name: "Classique", color: "Or", price: 12.99, quantity: 5, image: "/h" },
  });
  paid = await prisma.shipping.create({ data: { name: "Suivi", price: 4.5 } });
  free = await prisma.shipping.create({ data: { name: "Gratuit", price: 0 } });
});
afterAll(() => prisma.$disconnect());

const productItem = (quantity = 1) => ({ product: { id: product.id }, quantity });
const customItem = (quantity = 1) => ({
  product: {
    id: crypto.randomUUID(),
    material_id: material.id,
    hardware_id: hardware.id,
  },
  quantity,
});
const reserve = async (sid: string, cart = [productItem()]) =>
  reserveCheckout({
    sid,
    expiresAt: new Date(),
    ...(await prepareCheckout(cart, paid.id)),
  });
const productStock = async () =>
  (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).quantity;

test("a paid session creates one order, even if Stripe sends it twice", async () => {
  await reserve("s1", [productItem(), customItem(2)]);
  const orders = await Promise.all([
    completeCheckout("s1", customer),
    completeCheckout("s1", customer),
  ]);
  const again = await completeCheckout("s1", customer);

  expect(new Set([...orders, again].map(({ id }) => id)).size).toBe(1);
  expect(await prisma.clientOrder.count()).toBe(1);
  // 40 + 2 * 20.98 = 81.96, TPS 4.10, TVQ 8.18, shipping 4.50
  expect(again).toMatchObject({
    amount: 98.74,
    tax: 12.28,
    shipping: 4.5,
    payer_email: "client@example.com",
  });
  expect(again.products).toMatchObject([{ id: product.id, quantity: 1 }]);
  expect(again.custom_products).toMatchObject([{ quantity: 2, price: 20.98 }]);
  expect((await prisma.material.findFirstOrThrow()).quantity).toBe(3);
  expect((await prisma.hardware.findFirstOrThrow()).quantity).toBe(3);
  expect(await productStock()).toBe(0);
});

test("an expired session restores stock once", async () => {
  await reserve("s1");
  expect(await productStock()).toBe(0);
  await Promise.all([releaseCheckout("s1"), releaseCheckout("s1")]);
  await releaseCheckout("s1");
  expect(await productStock()).toBe(1);
});

test("a completed session is never released", async () => {
  await reserve("s1");
  await completeCheckout("s1", customer);
  await releaseCheckout("s1");
  expect(await productStock()).toBe(0);
  expect(await prisma.clientOrder.count()).toBe(1);
});

test("two customers cannot reserve the last item", async () => {
  const checkout = await prepareCheckout([productItem()], paid.id);
  const results = await Promise.allSettled(
    ["s1", "s2"].map((sid) =>
      reserveCheckout({ sid, expiresAt: new Date(), ...checkout }),
    ),
  );
  expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
  expect(await productStock()).toBe(0);
  expect(await prisma.checkoutSession.count()).toBe(1);
});

test("rejects carts that do not match the store", async () => {
  expect(prepareCheckout([], paid.id)).rejects.toThrow("cart_is_empty");
  expect(prepareCheckout([productItem(2)], paid.id)).rejects.toThrow("out_of_sync");
  expect(prepareCheckout([customItem(-1)], paid.id)).rejects.toThrow("out_of_sync");
  expect(prepareCheckout([customItem(0.5)], paid.id)).rejects.toThrow("out_of_sync");
  expect(prepareCheckout([productItem()], free.id)).rejects.toThrow(
    "shipping_invalid",
  );
  await prisma.material.updateMany({ data: { enabled: false } });
  await expect(prepareCheckout([customItem()], paid.id)).rejects.toThrow(
    "out_of_sync",
  );
});

test("free shipping applies from 4 items", async () => {
  const { breakdown } = await prepareCheckout([customItem(4)], free.id);
  expect(breakdown.shipping).toBe(0);
});
