import type { OrderStatus } from "@prisma/client";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Badge, type BadgeProps } from "./ui/badge";

// Variant kept for every status; the tint refinements live below
const variants: Record<OrderStatus, BadgeProps["variant"]> = {
  pending: "default-faded",
  shipped: "default",
  cancelled: "outline",
};

const tones: Record<OrderStatus, string> = {
  pending: "border-amber/45 bg-amber/15 text-[#7a4610]",
  shipped: "border-moss/25 bg-moss/10 text-moss",
  cancelled: "border-border bg-card/70 text-muted-foreground",
};

const dots: Record<OrderStatus, string> = {
  pending: "bg-amber",
  shipped: "bg-moss",
  cancelled: "bg-muted-foreground",
};

export default function OrderStatusBadge(props: { status: OrderStatus }) {
  const t = useTranslations("orderStatus");
  const { status } = props;
  return (
    <Badge
      variant={variants[status]}
      className={cn("gap-1.5 px-3 py-1 text-xs font-semibold", tones[status])}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", dots[status])}
      />
      {t(status)}
    </Badge>
  );
}
