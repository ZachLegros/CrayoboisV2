"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import {
  LuArrowRight,
  LuCheck,
  LuInfo,
  LuLockKeyhole,
  LuTruck,
} from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/currencyFormatter";
import { FREE_SHIPPING_QUANTITY, FREE_SHIPPING_SUBTOTAL } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCartStore } from "./store";

// Map database shipping method names to translation keys
const shippingNameToKey: Record<string, string> = {
  Gratuit: "shippingFree",
  "Sans suivi du colis": "shippingNoTracking",
  "Avec suivi du colis": "shippingWithTracking",
};

export default function CartBreakdown() {
  const { cart, cartState } = useCartStore();
  const t = useTranslations("cart");
  const tCheckout = useTranslations("checkout");
  const locale = useLocale();
  const { code, format } = useLocalPrice();
  const { breakdown, shipping, shippingMethods } = cartState;

  useEffect(() => {
    if (shippingMethods.length === 0) cart.fetchShippingMethods();
  }, []);

  if (shippingMethods.length === 0)
    return (
      <section
        aria-hidden="true"
        className="panel space-y-6 rounded-3xl p-6 lg:sticky lg:top-[5.5rem] lg:p-7"
      >
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-auto space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-14 rounded-2xl" />
          <Skeleton className="h-14 rounded-2xl" />
        </div>
        <div className="space-y-2.5 border-t border-border/70 pt-5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="mt-3 h-8 w-full" />
        </div>
        <Skeleton className="h-13 w-full rounded-full" />
      </section>
    );

  const isFree = shipping?.price === 0;
  const paidMethods = shippingMethods.filter((method) => method.price !== 0);
  const subtotal = cart.getTotalItemsPrice();
  const quantity = cart.getTotalQuantity();
  // Whichever of the two conditions is closer
  const progress = Math.min(
    1,
    Math.max(subtotal / FREE_SHIPPING_SUBTOTAL, quantity / FREE_SHIPPING_QUANTITY),
  );
  const percent = Math.round(progress * 100);

  const lines = [
    { label: t("subtotal"), amount: breakdown.subtotal },
    { label: t("shipping"), amount: breakdown.shipping },
  ];

  return (
    <section
      aria-label={t("summary")}
      className="panel rounded-3xl p-5 sm:p-7 lg:sticky lg:top-[5.5rem]"
    >
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-500",
            isFree ? "bg-moss text-white" : "bg-amber/15 text-ring",
          )}
        >
          {isFree ? (
            <LuCheck className="size-5" strokeWidth={2.4} />
          ) : (
            <LuTruck className="size-5" />
          )}
        </span>
        <div className="min-w-0 flex-auto">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[0.95rem] leading-snug font-semibold">
              {isFree
                ? t("freeShipping")
                : t("freeShippingLeft", {
                    amount: format(FREE_SHIPPING_SUBTOTAL - subtotal),
                    count: FREE_SHIPPING_QUANTITY - quantity,
                  })}
            </p>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-ring">
              {t("progressPercent", { percent })}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t("freeShippingProgress", { percent })}
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className={cn(
                "h-full origin-left rounded-full transition-transform duration-700 ease-out",
                isFree
                  ? "bg-gradient-to-r from-amber via-ring to-moss"
                  : "bg-gradient-to-r from-amber to-ring",
              )}
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </div>
      </div>

      {!isFree && (
        <div className="mt-6">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {t("shippingMethod")}
          </p>
          <RadioGroup
            className="mt-3 gap-2.5"
            aria-label={t("shippingMethod")}
            value={shipping?.id}
            onValueChange={(id) => cart.setShippingMethod(id)}
          >
            {paidMethods.map((method) => (
              <Label
                key={method.id}
                htmlFor={method.id}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border/80 bg-card/60 px-4 py-3.5 font-normal transition-[border-color,background-color,box-shadow] duration-200 hover:border-foreground/30 hover:bg-card has-[[data-state=checked]]:border-ring has-[[data-state=checked]]:bg-amber/10 has-[[data-state=checked]]:shadow-[0_10px_24px_-20px_rgb(168_69_10/0.9)]"
              >
                <RadioGroupItem value={method.id} id={method.id} />
                <span className="flex-auto text-[0.95rem] font-medium leading-snug">
                  {shippingNameToKey[method.name]
                    ? t(shippingNameToKey[method.name])
                    : method.name}
                </span>
                <span className="shrink-0 text-[0.95rem] font-semibold tabular-nums">
                  {format(method.price)}
                </span>
              </Label>
            ))}
          </RadioGroup>
        </div>
      )}

      <dl className="mt-6 space-y-2 border-t border-border/70 pt-5">
        {lines.map(({ label, amount }) => (
          <div key={label} className="flex justify-between text-[0.95rem]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{format(amount)}</dd>
          </div>
        ))}
        <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-border pt-4">
          <dt className="font-display text-2xl font-semibold tracking-[-0.01em]">
            {t("total", { currency: code })}
          </dt>
          <dd className="font-display text-[1.75rem] leading-none font-semibold tabular-nums">
            {format(breakdown.total)}
          </dd>
        </div>
      </dl>

      {code !== "CAD" && (
        <p className="mt-3 flex gap-2 text-sm leading-relaxed text-muted-foreground">
          <LuInfo className="mt-0.5 size-4 shrink-0" />
          <span>
            {t("approximate", {
              amount: formatPrice(breakdown.total, "CAD", locale),
            })}
          </span>
        </p>
      )}

      <Button
        variant="cedar"
        size="lg"
        className="mt-6 h-14 w-full gap-2 text-base"
        asChild
      >
        <Link href="/checkout">
          {t("order")}
          <LuArrowRight className="size-[18px]" />
        </Link>
      </Button>
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <LuLockKeyhole className="size-3.5 text-ring" />
          {tCheckout("securedBy")}
        </span>
        <span className="inline-flex items-center gap-1.5">{t("noAccount")}</span>
      </div>
    </section>
  );
}
