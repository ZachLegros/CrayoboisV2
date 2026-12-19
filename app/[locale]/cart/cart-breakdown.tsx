"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { useLocalPrice } from "@/components/LocalPrice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/currencyFormatter";
import { FREE_SHIPPING_QUANTITY, FREE_SHIPPING_SUBTOTAL } from "@/lib/pricing";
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
  const locale = useLocale();
  const { code, format } = useLocalPrice();
  const { breakdown, shipping, shippingMethods } = cartState;

  useEffect(() => {
    if (shippingMethods.length === 0) cart.fetchShippingMethods();
  }, []);

  if (shippingMethods.length === 0)
    return <Skeleton className="h-96 w-full rounded-2xl" />;

  const isFree = shipping?.price === 0;
  const paidMethods = shippingMethods.filter((method) => method.price !== 0);
  const subtotal = cart.getTotalItemsPrice();
  const quantity = cart.getTotalQuantity();
  // Whichever of the two conditions is closer
  const progress = Math.min(
    1,
    Math.max(subtotal / FREE_SHIPPING_SUBTOTAL, quantity / FREE_SHIPPING_QUANTITY),
  );

  const lines = [
    { label: t("subtotal"), amount: breakdown.subtotal },
    { label: t("shipping"), amount: breakdown.shipping },
  ];

  return (
    <section
      aria-label={t("summary")}
      className="rounded-2xl bg-card p-5 lg:sticky lg:top-24 lg:p-7"
    >
      <p className="font-semibold">
        {isFree
          ? t("freeShipping")
          : t("freeShippingLeft", {
              amount: format(FREE_SHIPPING_SUBTOTAL - subtotal),
              count: FREE_SHIPPING_QUANTITY - quantity,
            })}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full origin-left rounded-full bg-ring transition-transform duration-500"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {!isFree && (
        <RadioGroup
          className="mt-6 gap-3"
          aria-label={t("shippingMethod")}
          value={shipping?.id}
          onValueChange={(id) => cart.setShippingMethod(id)}
        >
          {paidMethods.map((method) => (
            <div className="flex items-center gap-3" key={method.id}>
              <RadioGroupItem value={method.id} id={method.id} />
              <Label
                htmlFor={method.id}
                className="flex flex-auto cursor-pointer justify-between text-base font-normal"
              >
                {shippingNameToKey[method.name]
                  ? t(shippingNameToKey[method.name])
                  : method.name}
                <span className="tabular-nums">{format(method.price)}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}

      <dl className="mt-6 space-y-1.5 border-t pt-5">
        {lines.map(({ label, amount }) => (
          <div key={label} className="flex justify-between">
            <dt>{label}</dt>
            <dd className="tabular-nums">{format(amount)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between pt-3 font-display text-2xl font-semibold">
          <dt>{t("total", { currency: code })}</dt>
          <dd>{format(breakdown.total)}</dd>
        </div>
      </dl>

      {code !== "CAD" && (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("approximate", { amount: formatPrice(breakdown.total, "CAD", locale) })}
        </p>
      )}

      <Button size="lg" className="mt-6 w-full" asChild>
        <Link href="/checkout">{t("order")}</Link>
      </Button>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        {t("noAccount")}
      </p>
    </section>
  );
}
