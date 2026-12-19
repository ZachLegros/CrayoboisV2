"use client";

import { useTranslations } from "next-intl";
import { use, useEffect } from "react";
import { LuChevronLeft } from "react-icons/lu";
import OrderBreakdown from "@/components/OrderBreakdown";
import { buttonVariants } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getUserOrders } from "../actions";
import { OrderDetailLoading } from "../loading";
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

  if (!order) return <OrderDetailLoading />;

  return (
    <>
      <Link
        href="/orders"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "mb-8 h-10 w-fit gap-1.5 pr-4 pl-2.5",
        )}
      >
        <LuChevronLeft className="size-4" />
        {t("backToOrders")}
      </Link>
      <OrderBreakdown order={order} />
    </>
  );
}
