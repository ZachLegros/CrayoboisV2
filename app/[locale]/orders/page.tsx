"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { LuArrowRight, LuInbox, LuReceiptText } from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import Reveal from "@/components/motion/Reveal";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { PageHeader } from "@/components/PageHeader";
import ProductThumb from "@/components/ProductThumb";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { productName } from "@/lib/catalog-names";
import { cad } from "@/lib/currencyFormatter";
import { getOrderProducts } from "@/lib/productUtils";
import { formatDate } from "@/lib/utils";
import { getUserOrders } from "./actions";
import Loading from "./loading";
import useUserOrdersStore from "./store";

export default function OrdersPage() {
  const { orders, setOrders, countOrders } = useUserOrdersStore();
  const t = useTranslations("orders");
  const tCart = useTranslations("cart");
  const locale = useLocale();

  useEffect(() => {
    if (orders === null) getUserOrders().then(setOrders);
  }, [orders]);

  if (orders === null) return <Loading />;

  if (countOrders() === 0)
    return (
      <div className="panel relative isolate mx-auto flex w-full max-w-3xl flex-col items-center overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12 sm:py-20">
        <div className="texture-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.07] mix-blend-multiply" />
        <LatheRings className="absolute top-1/2 left-1/2 -z-10 size-[34rem] -translate-x-1/2 -translate-y-1/2 text-amber/35" />
        <div className="relative flex size-20 items-center justify-center rounded-full border border-ring/25 bg-cream text-ring shadow-[0_18px_36px_-24px_rgb(168_69_10/0.8)]">
          <LuReceiptText className="size-8" strokeWidth={1.7} />
          <span className="absolute -top-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-cream bg-secondary text-foreground">
            <LuInbox className="size-3.5" />
          </span>
        </div>
        <p className="kicker mt-8">{t("noOrdersKicker")}</p>
        <h1 className="mt-3 max-w-xl font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.05] font-medium tracking-[-0.025em]">
          {t("noOrders")}
        </h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
          {t("noOrdersHint")}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button variant="cedar" size="lg" className="gap-2" asChild>
            <Link href="/custom-order">
              {tCart("orderCustom")}
              <LuArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">{tCart("viewProducts")}</Link>
          </Button>
        </div>
      </div>
    );

  return (
    <>
      <PageHeader kicker={t("kicker")} title={t("title")} intro={t("intro")} />
      <ul className="mt-8 flex list-none flex-col gap-4 lg:mt-12">
        {Object.values(orders).map((order, index) => {
          const products = getOrderProducts(order);
          return (
            <Reveal as="li" key={order.id} delay={Math.min(index, 5) * 70} y={1.2}>
              <Link
                href={`/orders/${order.id}`}
                className="panel group flex flex-col gap-5 rounded-3xl p-4 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-ring/45 hover:shadow-[0_24px_44px_-30px_rgb(56_36_16/0.55)] sm:p-5 md:flex-row md:items-center md:gap-6"
              >
                <div className="flex shrink-0 gap-2.5">
                  {products.slice(0, 2).map((product) => (
                    <ProductThumb
                      key={product.id}
                      product={product}
                      className="w-[calc(50%-0.3125rem)] transition-transform duration-500 group-hover:scale-[1.02] md:w-36"
                    />
                  ))}
                </div>
                <div className="min-w-0 flex-auto">
                  <p className="font-display text-xl font-medium tracking-[-0.01em] decoration-ring decoration-2 underline-offset-4 group-hover:underline lg:text-2xl">
                    {t("orderTitle", { orderNo: order.order_no })}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDate(order.created_at, locale)}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-foreground/85">
                    {products
                      .map((product) => productName(product, locale))
                      .join(" + ")}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-4 md:flex-col md:items-end md:gap-2.5 md:border-t-0 md:pt-0 md:pl-6">
                  <span className="font-display text-xl font-semibold tabular-nums lg:text-2xl">
                    {cad(order.amount, locale)}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <span
                  aria-hidden="true"
                  className="hidden size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-[background-color,color,border-color,transform] duration-300 group-hover:translate-x-0.5 group-hover:border-ring group-hover:bg-ring group-hover:text-white lg:flex"
                >
                  <LuArrowRight className="size-4" />
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </>
  );
}
