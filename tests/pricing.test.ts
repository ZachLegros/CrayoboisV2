import { expect, test } from "bun:test";
import { getBreakdown, isShippingFree } from "@/lib/pricing";

test("computes Quebec taxes to the cent", () => {
  expect(getBreakdown([{ price: 20.98, quantity: 1 }], 4.5)).toEqual({
    subtotal: 20.98,
    tps: 1.05,
    tvq: 2.09,
    shipping: 4.5,
    total: 28.62,
  });
});

test("the total is the exact sum of its parts", () => {
  for (let cents = 1; cents < 5000; cents += 7) {
    const b = getBreakdown([{ price: cents / 100, quantity: 3 }], 12.31);
    const sum = [b.subtotal, b.tps, b.tvq, b.shipping].reduce(
      (acc, price) => acc + Math.round(price * 100),
      0,
    );
    expect(Math.round(b.total * 100)).toBe(sum);
  }
});

test("shipping is free from 4 items or $150", () => {
  expect(isShippingFree(3, 149.99)).toBe(false);
  expect(isShippingFree(4, 10)).toBe(true);
  expect(isShippingFree(1, 150)).toBe(true);
});
