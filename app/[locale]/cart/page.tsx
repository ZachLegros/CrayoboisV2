"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import CartBreakdown from "./cart-breakdown";
import CartItem from "./cart-item";
import Loading from "./loading";
import { useCartStore } from "./store";

export default function CartPage() {
  const { cart, cartState } = useCartStore();
  const t = useTranslations("cart");
  // The server does not know the cart: wait for it instead of showing it empty
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(true);
    cart.sync();
  }, []);

  if (!isReady) return <Loading />;

  if (cartState.items.length === 0)
    return (
      <div className="shell py-12 lg:py-20">
        <h1 className="font-display text-4xl font-medium lg:text-5xl">
          {t("empty")}
        </h1>
        <p className="mt-4 text-lg">{t("emptyHint")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link href="/custom-order">{t("orderCustom")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">{t("viewProducts")}</Link>
          </Button>
        </div>
      </div>
    );

  return (
    <div className="shell py-8 lg:py-12">
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-6xl">
        {t("title")}
      </h1>
      <div className="mt-6 grid items-start gap-10 lg:mt-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <ul className="divide-y">
          {cartState.items.toReversed().map((item) => {
            const product = cartState.itemData[item.product.id];
            return (
              product && (
                <CartItem
                  key={product.id}
                  product={product}
                  quantity={item.quantity}
                />
              )
            );
          })}
        </ul>
        <CartBreakdown />
      </div>
    </div>
  );
}
