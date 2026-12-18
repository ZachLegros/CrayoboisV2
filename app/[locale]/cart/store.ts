import { create } from "zustand";

import { Cart, emptyCart } from "./cart-view";
import type { CartState } from "./types";

export type CartStore = {
  cart: Cart;
  cartState: CartState;
};

export const useCartStore = create<CartStore>((set) => {
  const cart = new Cart((state) => set({ cartState: { ...state } }));
  return {
    cart,
    cartState: emptyCart,
  };
});

// The server renders an empty cart. React uses that initial state while it takes
// over the page, then switches to this one.
if (typeof window !== "undefined") {
  useCartStore.setState(({ cart }) => ({ cartState: cart.getState() }));
}
