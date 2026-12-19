"use client";

import type { ClientOrder, OrderStatus } from "@prisma/client";
import { createColumnHelper } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { Spinner } from "@/components/ui/spinner";
import { TableCell } from "@/components/ui/table";
import { cad } from "@/lib/currencyFormatter";
import { dayjs } from "@/lib/utils";
import AdminTable, { type features } from "../admin-table";
import useAdminStore from "../store";

export default function OrdersTable(props: { orders: ClientOrder[] }) {
  const { orders: ordersFromDb } = props;
  const { orders, setOrders } = useAdminStore();
  const t = useTranslations("admin");

  const tableDefinition = useMemo(() => {
    if (Object.keys(orders).length === 0) return { columns: [], data: [] };
    const columnHelper = createColumnHelper<
      typeof features,
      Pick<
        ClientOrder,
        "order_no" | "created_at" | "payer_name" | "amount" | "status" | "id"
      >
    >();
    const columns = columnHelper.columns([
      columnHelper.accessor("order_no", {
        header: () => "#",
        cell: (props) => (
          <TableCell className="font-display font-semibold tabular-nums">
            #{props.cell.renderValue()}
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "w-[6rem]",
        },
      }),
      columnHelper.accessor("created_at", {
        header: () => t("date"),
        cell: (props) => (
          <TableCell className="whitespace-nowrap text-muted-foreground">
            {dayjs(props.cell.renderValue()).format("D MMM YYYY")}
          </TableCell>
        ),
      }),
      columnHelper.accessor("payer_name", {
        header: () => t("name"),
        cell: (props) => (
          <TableCell className="capitalize">
            <span className="line-clamp-2 font-medium text-foreground">
              {props.getValue()}
            </span>
          </TableCell>
        ),
      }),
      columnHelper.accessor("amount", {
        header: () => t("total"),
        cell: (props) => (
          <TableCell className="font-semibold tabular-nums">
            {cad(props.getValue())}
          </TableCell>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("status", {
        header: () => t("status"),
        cell: (props) => (
          <TableCell className="text-right">
            <OrderStatusBadge status={props.cell.renderValue() as OrderStatus} />
          </TableCell>
        ),
        meta: {
          columnStyle: "text-right w-[9rem]",
        },
      }),
    ]);

    const ordersArray = Object.keys(orders).map((orderId) => ({
      order_no: orders[orderId].order_no,
      created_at: orders[orderId].created_at,
      payer_name: orders[orderId].payer_name,
      amount: orders[orderId].amount,
      status: orders[orderId].status,
      id: orderId,
    }));

    return { columns, data: ordersArray };
  }, [orders, t]);

  useEffect(() => {
    if (Object.keys(orders).length === 0) setOrders(ordersFromDb);
  }, [ordersFromDb]);

  if (Object.keys(orders).length === 0)
    return (
      <div className="flex min-h-[24rem] flex-auto items-center justify-center">
        <Spinner className="size-8 text-ring" />
      </div>
    );

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/orders"
      initialSort={{ id: "order_no", desc: true }}
    />
  );
}
