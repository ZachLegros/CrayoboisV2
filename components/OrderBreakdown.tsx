import type { ClientOrder } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-5xl">
          {t("orderTitle", { orderNo: order.order_no })}
        </h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-lg text-muted-foreground">
        {t("placedOn", { date: formatDate(order.created_at, locale) })}
      </p>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
        <ul className="divide-y">
          {getOrderProducts(order).map((product) => (
            <li key={product.id} className="flex items-center gap-5 py-4 first:pt-0">
              <ProductThumb product={product} className="w-28 sm:w-44" />
              <div className="flex flex-auto flex-col justify-between gap-x-6 sm:flex-row">
                <p className="font-semibold">
                  {product.name}
                  {product.quantity > 1 && ` × ${product.quantity}`}
                </p>
                <p className="shrink-0 tabular-nums">
                  {cad(product.price * product.quantity, locale)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-6 rounded-2xl bg-card p-5 lg:p-7">
          <dl className="space-y-1.5">
            {lines.map(({ label, amount }) => (
              <div key={label} className="flex justify-between">
                <dt>{label}</dt>
                <dd className="tabular-nums">{cad(amount, locale)}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between pt-2 font-display text-xl font-semibold">
              <dt>{tCart("total", { currency: "CAD" })}</dt>
              <dd>{cad(order.amount, locale)}</dd>
            </div>
          </dl>
          <div className="border-t pt-5">
            <h2 className="font-semibold">{t("generalInfo")}</h2>
            <p>{order.payer_name}</p>
            <p className="break-all">{order.payer_email}</p>
          </div>
          <div>
            <h2 className="font-semibold">{t("shippingAddress")}</h2>
            <address className="not-italic">
              {order.address_street}
              <br />
              {order.address_city}, {order.address_state} {order.address_zip}
              <br />
              {order.address_country}
            </address>
          </div>
        </div>
      </div>
    </div>
  );
}
