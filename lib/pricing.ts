export const TPS_RATE = 0.05;
export const TVQ_RATE = 0.09975;

export type PriceBreakdown = {
  subtotal: number;
  tps: number;
  tvq: number;
  shipping: number;
  total: number;
};

export const toCents = (price: number) => Math.round(price * 100);

// The only place where totals and taxes are computed. Works in cents so that the
// cart, Stripe and the saved order always agree.
export function getBreakdown(
  items: { price: number; quantity: number }[],
  shippingPrice: number,
): PriceBreakdown {
  const subtotal = items.reduce(
    (acc, item) => acc + toCents(item.price) * item.quantity,
    0,
  );
  const tps = Math.round(subtotal * TPS_RATE);
  const tvq = Math.round(subtotal * TVQ_RATE);
  const shipping = toCents(shippingPrice);
  return {
    subtotal: subtotal / 100,
    tps: tps / 100,
    tvq: tvq / 100,
    shipping: shipping / 100,
    total: (subtotal + tps + tvq + shipping) / 100,
  };
}

export const isShippingFree = (totalQuantity: number, subtotal: number) =>
  totalQuantity >= 4 || subtotal >= 150;
