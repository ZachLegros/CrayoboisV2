"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import ProductThumb from "@/components/ProductThumb";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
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
      <div>
        <h1 className="font-display text-4xl font-medium lg:text-5xl">
          {t("noOrders")}
        </h1>
        <p className="mt-4 text-lg">{t("noOrdersHint")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link href="/custom-order">{tCart("orderCustom")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">{tCart("viewProducts")}</Link>
          </Button>
        </div>
      </div>
    );

  return (
    <>
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-6xl">
        {t("title")}
      </h1>
      <ul className="mt-6 divide-y lg:mt-10">
        {Object.values(orders).map((order) => {
          const products = getOrderProducts(order);
          return (
            <li key={order.id}>
              <Link
                href={`/orders/${order.id}`}
                className="group flex flex-wrap items-center gap-x-6 gap-y-4 py-5 md:flex-nowrap"
              >
                <div className="flex gap-2 md:w-80 md:shrink-0">
                  {products.slice(0, 2).map((product) => (
                    <ProductThumb
                      key={product.id}
                      product={product}
                      className="w-36"
                    />
                  ))}
                </div>
                <div className="min-w-0 flex-auto">
                  <p className="font-display text-xl font-medium decoration-ring decoration-2 underline-offset-4 group-hover:underline">
                    {t("orderTitle", { orderNo: order.order_no })}
                  </p>
                  <p className="text-muted-foreground">
                    {formatDate(order.created_at, locale)}
                  </p>
                  <p className="mt-1 truncate">
                    {products.map(({ name }) => name).join(" + ")}
                  </p>
                </div>
                <div className="flex items-center gap-4 md:flex-col md:items-end md:gap-2">
                  <span className="text-lg font-semibold tabular-nums">
                    {cad(order.amount, locale)}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
