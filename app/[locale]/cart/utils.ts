import type { CartCustomProduct, CartProductType } from "./types";

export const isCartCustomProduct = (
  cartProduct: CartProductType,
): cartProduct is CartCustomProduct => {
  return (
    (cartProduct as CartCustomProduct).material_id !== undefined &&
    (cartProduct as CartCustomProduct).hardware_id !== undefined
  );
};
