import type { OrderStatus } from "@prisma/client";
import { useTranslations } from "next-intl";
import { Badge, type BadgeProps } from "./ui/badge";

const variants: Record<OrderStatus, BadgeProps["variant"]> = {
  pending: "default-faded",
  shipped: "default",
  cancelled: "outline",
};

export default function OrderStatusBadge(props: { status: OrderStatus }) {
  const t = useTranslations("orderStatus");
  return <Badge variant={variants[props.status]}>{t(props.status)}</Badge>;
}
