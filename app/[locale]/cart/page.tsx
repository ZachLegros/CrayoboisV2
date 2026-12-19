"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LuArrowRight, LuShoppingBag } from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import { PageHeader } from "@/components/PageHeader";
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
        <div className="panel relative isolate mx-auto flex max-w-3xl flex-col items-center overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12 sm:py-20">
          <div className="texture-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.07] mix-blend-multiply" />
          <LatheRings className="absolute top-1/2 left-1/2 -z-10 size-[34rem] -translate-x-1/2 -translate-y-1/2 text-amber/35" />
          <div className="relative flex size-20 items-center justify-center rounded-full border border-ring/25 bg-cream text-ring shadow-[0_18px_36px_-24px_rgb(168_69_10/0.8)]">
            <LuShoppingBag className="size-8" strokeWidth={1.7} />
            <span className="absolute -top-1 -right-1 size-3.5 rounded-full border-2 border-cream bg-amber" />
          </div>
          <p className="kicker mt-8">{t("emptyKicker")}</p>
          <h1 className="mt-3 max-w-xl font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.05] font-medium tracking-[-0.025em]">
            {t("empty")}
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
            {t("emptyHint")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button variant="cedar" size="lg" className="gap-2" asChild>
              <Link href="/custom-order">
                {t("orderCustom")}
                <LuArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/products">{t("viewProducts")}</Link>
            </Button>
          </div>
        </div>
      </div>
    );

  const totalQuantity = cartState.items.reduce(
    (acc, item) => acc + item.quantity,
    0,
  );
  const items = cartState.items.toReversed();

  return (
    <div className="shell py-10 lg:py-16">
      <PageHeader kicker={t("kicker")} title={t("title")}>
        <p className="inline-flex w-max items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-1.5 text-sm font-semibold text-foreground shadow-[0_8px_20px_-18px_rgb(56_36_16/0.7)]">
          <span className="size-1.5 rounded-full bg-ring" aria-hidden="true" />
          {t("itemsCount", { count: totalQuantity })}
        </p>
      </PageHeader>
      <div className="mt-8 grid items-start gap-8 lg:mt-12 lg:grid-cols-[1fr_25rem] lg:gap-12">
        <ul className="flex list-none flex-col gap-4">
          {items.map((item, index) => {
            const product = cartState.itemData[item.product.id];
            return (
              product && (
                <CartItem
                  key={product.id}
                  product={product}
                  quantity={item.quantity}
                  index={index}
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
