import { getBreakdown, isShippingFree } from "@/lib/pricing";
import { type DbProduct, getHardwareId, getMaterialId } from "@/lib/productUtils";
import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/utils";
import { fetchShippingMethods, syncCart as syncCartAction } from "./actions";
import type {
  CartItemData,
  CartItems,
  CartItemType,
  CartProductType,
  CartState,
} from "./types";

export const emptyCart: CartState = {
  items: [],
  itemData: {},
  shipping: null,
  shippingMethods: [],
  breakdown: getBreakdown([], 0),
};

export class Cart {
  private state: CartState = emptyCart;
  onStateChange: (state: CartState) => void;

  constructor(onStateChange: (state: CartState) => void) {
    this.state = {
      ...emptyCart,
      items: this.getCartFromLocalStorage(),
      itemData: this.getCartItemDataFromLocalStorage(),
    };
    this.onStateChange = onStateChange;
  }

  private setState = (state: Partial<CartState>) => {
    this.state = { ...this.state, ...state };
    this.onStateChange(this.state);
  };

  getState = () => {
    return { ...this.state };
  };

  private setItems = (items: CartItems) => {
    this.setState({ items });
    this.setItemsInLocalStorage(items);
  };

  private setItemData = (itemData: CartItemData) => {
    this.setState({ itemData });
    this.inferShippingMethod();
    this.inferBreakdown();
    this.setItemDataInLocalStorage(itemData);
  };

  addItem = (product: DbProduct) => {
    const alreadyInCart = this.has(product.id);
    if (alreadyInCart) return;
    const newCartItems = [
      ...this.state.items,
      {
        product: {
          id: product.id,
          material_id: getMaterialId(product),
          hardware_id: getHardwareId(product),
        },
        quantity: 1,
      },
    ];
    const newCartItemData = { ...this.state.itemData, [product.id]: product };
    this.setItems(newCartItems);
    this.setItemData(newCartItemData);
  };

  removeItem = (productId: string) => {
    const newCartItems = this.state.items.filter(
      (item) => item.product.id !== productId,
    );
    const newCartItemData = {
      ...this.state.itemData,
      [productId]: undefined,
    };
    this.setItems(newCartItems);
    this.setItemData(newCartItemData);
  };

  updateItem = <P extends keyof CartItemType<CartProductType>>(
    productId: string,
    property: P,
    value: CartItemType<CartProductType>[P],
  ) => {
    const newCartItems: CartItems = [...this.state.items].map((item) =>
      item.product.id === productId ? { ...item, [property]: value } : item,
    );
    this.setItems(newCartItems);
    this.inferShippingMethod();
    this.inferBreakdown();
  };

  has = (productId: string) => {
    return this.state.items.some((item) => item.product.id === productId);
  };

  clear = () => {
    this.setItems([]);
    this.setItemData({});
  };

  getTotalItemsPrice = () => {
    return this.state.items.reduce((acc, item) => {
      const product = this.state.itemData[item.product.id];
      if (product === undefined) return acc;
      return acc + product.price * item.quantity;
    }, 0);
  };

  getTotalQuantity = () => {
    return this.state.items.reduce((acc, item) => acc + item.quantity, 0);
  };

  private inferBreakdown = () => {
    const { items, itemData, shipping } = this.state;
    const pricedItems = shipping
      ? items.map((item) => ({
          price: itemData[item.product.id]?.price ?? 0,
          quantity: item.quantity,
        }))
      : [];
    this.setState({ breakdown: getBreakdown(pricedItems, shipping?.price ?? 0) });
  };

  // At most once an hour, unless the server said that the cart is out of date
  sync = async ({ force = false } = {}) => {
    const lastSync = parseInt(safeLocalStorageGet("lastSync") ?? "0", 10);
    if (!force && Date.now() - lastSync < 1000 * 60 * 60) return;

    const syncedCart = await syncCartAction(this.state.items);
    const newCartItems: CartItems = syncedCart.map(({ product, quantity }) => ({
      product: {
        id: product.id,
        material_id: getMaterialId(product),
        hardware_id: getHardwareId(product),
      },
      quantity,
    }));
    const newCartItemData: CartItemData = syncedCart.reduce((acc, { product }) => {
      acc[product.id as keyof CartItemData] = product;
      return acc;
    }, {} as CartItemData);
    safeLocalStorageSet("lastSync", Date.now().toString());
    this.setItems(newCartItems);
    this.setItemData(newCartItemData);
  };

  fetchShippingMethods = async () => {
    const shippingMethods = await fetchShippingMethods();
    this.setState({ shippingMethods });
    this.inferShippingMethod();
    this.inferBreakdown();
  };

  setShippingMethod = (id: string) => {
    const correspondingMethod = this.state.shippingMethods.find(
      (item) => item.id === id,
    );
    this.setState({ shipping: correspondingMethod ?? null });
    this.inferBreakdown();
  };

  private inferShippingMethod = () => {
    const freeMethod = this.state.shippingMethods.filter(
      (method) => method.price === 0,
    )[0];
    const nonFreeMethods = this.state.shippingMethods
      .filter((method) => method.price !== 0)
      .sort((a, b) => a.price - b.price);

    if (isShippingFree(this.getTotalQuantity(), this.getTotalItemsPrice())) {
      this.setState({ shipping: freeMethod });
      return;
    }
    this.setState({ shipping: nonFreeMethods[0] });
  };

  private getCartFromLocalStorage = (): CartItems => {
    const cartString = safeLocalStorageGet("cart");
    const cart: CartItems = cartString ? JSON.parse(cartString) : [];
    return cart;
  };

  private getCartItemDataFromLocalStorage = (): CartItemData => {
    const itemDataString = safeLocalStorageGet("itemData");
    const itemData = itemDataString ? JSON.parse(itemDataString) : {};
    return itemData;
  };

  private setItemsInLocalStorage = (items: CartItems) => {
    safeLocalStorageSet("cart", JSON.stringify(items));
  };

  private setItemDataInLocalStorage = (itemData: CartItemData) => {
    safeLocalStorageSet("itemData", JSON.stringify(itemData));
  };
}
