import type { ClientOrder } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import {
  LuCalendarDays,
  LuMapPin,
  LuReceiptText,
  LuUserRound,
} from "react-icons/lu";
import { productName } from "@/lib/catalog-names";
import { cad } from "@/lib/currencyFormatter";
import { getOrderProducts } from "@/lib/productUtils";
import { formatDate, getNetAmount } from "@/lib/utils";
import OrderStatusBadge from "./OrderStatusBadge";
import ProductThumb from "./ProductThumb";

export default function OrderBreakdown(props: { order: ClientOrder }) {
  const { order } = props;
  const t = useTranslations("orders");
  const tCart = useTranslations("cart");
  const locale = useLocale();

  const lines = [
    { label: tCart("subtotal"), amount: getNetAmount(order) },
    ...(order.tax > 0 ? [{ label: t("taxes"), amount: order.tax }] : []),
    { label: tCart("shipping"), amount: order.shipping },
  ];

  return (
    <div>
      <div className="border-b border-border/70 pb-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-amber/15 text-ring">
            <LuReceiptText className="size-[18px]" />
          </span>
          <OrderStatusBadge status={order.status} />
        </div>
        <h1 className="mt-4 font-display text-[clamp(2rem,3.8vw,3.25rem)] leading-[1.05] font-medium tracking-[-0.025em]">
          {t("orderTitle", { orderNo: order.order_no })}
        </h1>
        <p className="mt-3 inline-flex items-center gap-2 text-base text-muted-foreground lg:text-lg">
          <LuCalendarDays className="size-4 shrink-0 text-ring" />
          {t("placedOn", { date: formatDate(order.created_at, locale) })}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_23rem] lg:gap-12">
        <ul className="flex list-none flex-col gap-3">
          {getOrderProducts(order).map((product) => (
            <li
              key={product.id}
              className="panel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5"
            >
              <ProductThumb product={product} className="w-full sm:w-40" />
              <div className="flex min-w-0 flex-auto flex-col gap-1">
                <p className="font-display text-lg leading-snug font-medium tracking-[-0.01em] lg:text-xl">
                  {productName(product, locale)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {product.quantity > 1
                    ? t("quantityTimes", {
                        quantity: product.quantity,
                        price: cad(product.price, locale),
                      })
                    : cad(product.price, locale)}
                </p>
              </div>
              <p className="shrink-0 font-display text-xl font-semibold tabular-nums sm:pr-2 sm:text-right">
                {cad(product.price * product.quantity, locale)}
              </p>
            </li>
          ))}
        </ul>

        <aside className="panel overflow-hidden rounded-3xl lg:sticky lg:top-[5.5rem]">
          <div className="p-5 sm:p-7">
            <dl className="space-y-2 text-[0.95rem]">
              {lines.map(({ label, amount }) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium tabular-nums">{cad(amount, locale)}</dd>
                </div>
              ))}
              <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-border pt-4">
                <dt className="font-display text-2xl font-semibold tracking-[-0.01em]">
                  {tCart("total", { currency: "CAD" })}
                </dt>
                <dd className="font-display text-[1.75rem] leading-none font-semibold tabular-nums">
                  {cad(order.amount, locale)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-border/70 bg-secondary/35 px-5 py-5 sm:px-7">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              <LuUserRound className="size-4 text-ring" />
              {t("generalInfo")}
            </h2>
            <p className="mt-2.5 font-display text-lg leading-snug font-medium">
              {order.payer_name}
            </p>
            <p className="break-all text-sm text-muted-foreground">
              {order.payer_email}
            </p>
          </div>

          <div className="border-t border-border/70 px-5 py-5 sm:px-7">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              <LuMapPin className="size-4 text-ring" />
              {t("shippingAddress")}
            </h2>
            <address className="mt-2.5 text-[0.95rem] leading-relaxed not-italic">
              {order.address_street}
              <br />
              {order.address_city}, {order.address_state} {order.address_zip}
              <br />
              {order.address_country}
            </address>
          </div>
        </aside>
      </div>
    </div>
  );
}
