"use client";

import type { ClientOrder } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { cad, cadPrecision } from "@/lib/currencyFormatter";
import { dayjs } from "@/lib/utils";
import Metric from "./metric";
import useAdminStore from "./store";

export default function Metrics(props: { orders: ClientOrder[] }) {
  const { orders } = props;
  const { setOrders } = useAdminStore();
  const t = useTranslations("admin");

  const metrics = useMemo(() => {
    const x = orders.map((order) => dayjs(order.created_at).valueOf());
    const ordersAmountY: number[] = [];
    const revenueY: number[] = [];
    const clientsY: number[] = [];
    const emails = new Set<string>();
    for (let i = 0; i < orders.length; i++) {
      if (i === 0) {
        ordersAmountY.push(1);
        revenueY.push(cadPrecision(orders[i].amount));
        clientsY.push(1);
        emails.add(orders[i].payer_email);
      } else {
        ordersAmountY.push(ordersAmountY[i - 1] + 1);
        revenueY.push(cadPrecision(orders[i].amount + revenueY[i - 1]));
        if (!emails.has(orders[i].payer_email)) {
          clientsY.push(clientsY[i - 1] + 1);
          emails.add(orders[i].payer_email);
        } else {
          clientsY.push(clientsY[i - 1]);
        }
      }
    }

    return [
      {
        metricKey: "grossRevenue" as const,
        name: t("grossRevenue"),
        data: x.map((value, i) => ({ x: value, y: revenueY[i] })),
        currentValue:
          revenueY.length > 0 ? cad(revenueY[revenueY.length - 1]) : cad(0),
      },
      {
        metricKey: "orders" as const,
        name: t("orders"),
        data: x.map((value, i) => ({ x: value, y: ordersAmountY[i] })),
        currentValue: `${orders.length}`,
      },
      {
        metricKey: "clients" as const,
        name: t("clients"),
        data: x.map((value, i) => ({ x: value, y: clientsY[i] })),
        currentValue: `${clientsY[clientsY.length - 1] ?? 0}`,
      },
    ];
  }, [orders, t]);

  useEffect(() => {
    setOrders(orders);
  }, [orders]);

  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {metrics.map((metric) => (
        <Metric key={metric.metricKey} {...metric} />
      ))}
    </div>
  );
}
