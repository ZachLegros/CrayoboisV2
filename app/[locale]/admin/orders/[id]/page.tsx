"use client";

import { use, useEffect } from "react";
import OrderBreakdown from "@/components/OrderBreakdown";
import useAdminStore from "../../store";
import { getOrders } from "../actions";
import OrderHeader from "./order-header";

export default function Order({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { orders, setOrders } = useAdminStore();
  const order = orders[id] ?? null;

  useEffect(() => {
    if (!order) getOrders().then((orders) => setOrders(orders));
  }, [order]);

  if (!order) return null;

  return (
    <>
      <OrderHeader order={order} />
      <OrderBreakdown order={order} />
    </>
  );
}
