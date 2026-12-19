"use client";

import { useTranslations } from "next-intl";
import { use, useEffect } from "react";
import OrderBreakdown from "@/components/OrderBreakdown";
import { Link, useRouter } from "@/i18n/navigation";
import { getUserOrders } from "../actions";
import Loading from "../loading";
import useUserOrdersStore from "../store";

export default function UserOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations("orders");
  const { orders, setOrders } = useUserOrdersStore();
  const order = orders?.[id] ?? null;

  useEffect(() => {
    if (!order) {
      getUserOrders().then((orders) => {
        const ordersMap = setOrders(orders);
        const currentOrderExists = !!ordersMap?.[id];
        if (!currentOrderExists) router.push("/orders");
      });
    }
  }, [order]);

  if (!order) return <Loading />;

  return (
    <>
      <Link
        href="/orders"
        className="mb-6 w-max font-semibold underline decoration-ring decoration-2 underline-offset-4"
      >
        {t("title")}
      </Link>
      <OrderBreakdown order={order} />
    </>
  );
}
