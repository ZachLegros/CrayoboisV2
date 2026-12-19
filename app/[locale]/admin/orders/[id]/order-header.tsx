"use client";

import type { ClientOrder, OrderStatus } from "@prisma/client";
import { useTranslations } from "next-intl";
import { LuArrowLeft } from "react-icons/lu";
import { ComboBoxResponsive } from "@/components/ComboBoxResponsive";
import { toast } from "@/components/ui/use-toast";
import { Link } from "@/i18n/navigation";
import useAdminStore from "../../store";
import { updateOrderStatusInDb } from "../actions";

export default function OrderHeader(props: { order: ClientOrder }) {
  const { order } = props;
  const { updateOrderStatus } = useAdminStore();
  const t = useTranslations("admin");
  const tStatus = useTranslations("orderStatus");

  const statuses: { [K in OrderStatus]: string } = {
    pending: tStatus("pending"),
    shipped: tStatus("shipped"),
    cancelled: tStatus("cancelled"),
  };

  const handleValueChange = (value: string) => {
    const status = value as OrderStatus;
    if (status === order.status) return;
    updateOrderStatusInDb(order.id, status).then((success) => {
      if (success) {
        updateOrderStatus(order.id, status);
        toast({
          title: t("statusUpdateSuccess", { orderNo: order.order_no }),
        });
      } else {
        toast({
          title: t("statusUpdateError"),
          variant: "destructive",
        });
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border/70 bg-card/70 px-3 py-2.5 sm:px-4">
      <Link
        href="/admin/orders"
        className="inline-flex h-10 items-center gap-1.5 rounded-full pr-4 pl-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <LuArrowLeft className="size-4" aria-hidden="true" />
        {t("backToOrders")}
      </Link>
      <div className="flex items-center gap-3">
        <span className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {t("orderStatusLabel")}
        </span>
        <ComboBoxResponsive
          defaultKey={order.status}
          onValueChange={handleValueChange}
          items={statuses}
        />
      </div>
    </div>
  );
}
