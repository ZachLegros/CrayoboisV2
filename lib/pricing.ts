export type PriceBreakdown = {
  subtotal: number;
  shipping: number;
  total: number;
};

export const toCents = (price: number) => Math.round(price * 100);

// The only place where totals are computed. Works in cents so that the
// cart, Stripe and the saved order always agree.
export function getBreakdown(
  items: { price: number; quantity: number }[],
  shippingPrice: number,
): PriceBreakdown {
  const subtotal = items.reduce(
    (acc, item) => acc + toCents(item.price) * item.quantity,
    0,
  );
  const shipping = toCents(shippingPrice);
  return {
    subtotal: subtotal / 100,
    shipping: shipping / 100,
    total: (subtotal + shipping) / 100,
  };
}

export const FREE_SHIPPING_QUANTITY = 4;
export const FREE_SHIPPING_SUBTOTAL = 150;

export const isShippingFree = (totalQuantity: number, subtotal: number) =>
  totalQuantity >= FREE_SHIPPING_QUANTITY || subtotal >= FREE_SHIPPING_SUBTOTAL;
