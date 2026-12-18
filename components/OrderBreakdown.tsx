import type { ClientOrder } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { ItemImages } from "@/app/[locale]/cart/cart-item";
import { cad } from "@/lib/currencyFormatter";
import type { DbProduct } from "@/lib/productUtils";
import { dayjs, getNetAmount, getTps, getTvq } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

export default function OrderBreakdown(props: { order: ClientOrder }) {
  const { order } = props;
  const t = useTranslations("orders");
  const tStatus = useTranslations("orderStatus");
  const tCart = useTranslations("cart");
  const locale = useLocale();

  let products: DbProduct[] = [];

  if (Array.isArray(order.products))
    products = [...products, ...(order.products as DbProduct[])];
  if (Array.isArray(order.custom_products))
    products = [...products, ...(order.custom_products as DbProduct[])];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <h2 className="text-xl font-semibold mb-1">{t("generalInfo")}</h2>
          <ul className="flex flex-col gap-0.5">
            <li>
              <b>{t("name")}:</b> {order.payer_name}
            </li>
            <li>
              <b>{t("email")}:</b> {order.payer_email}
            </li>
            <li>
              <b>{t("date")}:</b>{" "}
              {dayjs(order.created_at)
                .locale(locale === "fr" ? "fr-ca" : "en")
                .format("D MMMM YYYY")}
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-1">{t("shippingAddress")}</h2>
          <ul className="flex flex-col gap-0.5">
            <li>
              <b>{t("address")}:</b> {order.address_street}
            </li>
            <li>
              <b>{t("city")}:</b> {order.address_city}, {order.address_state},{" "}
              {order.address_country}
            </li>
            <li>
              <b>{t("postalCode")}:</b> {order.address_zip}
            </li>
          </ul>
        </div>
      </div>
      <div>
        <h2 className="text-xl font-semibold mb-2">
          {t("orderTitle", {
            orderNo: order.order_no,
            status: tStatus(order.status),
          })}
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("image")}</TableHead>
              <TableHead className="min-w-[115px]">{t("productName")}</TableHead>
              <TableHead className="text-right">{tCart("quantity")}</TableHead>
              <TableHead className="text-right">{tCart("subtotal")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex rounded-sm overflow-hidden w-[75px] md:w-[150px] h-max">
                    <ItemImages product={product} />
                  </div>
                </TableCell>
                <TableCell className="capitalize">{product.name}</TableCell>
                <TableCell className="text-right">{product.quantity}</TableCell>
                <TableCell className="text-right">
                  {cad(product.price * product.quantity)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                {tCart("subtotal")}
              </TableCell>
              <TableCell className="text-right">
                {cad(getNetAmount(order))}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                {tCart("tps")}
              </TableCell>
              <TableCell className="text-right">
                {cad(getTps(getNetAmount(order)))}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                {tCart("tvq")}
              </TableCell>
              <TableCell className="text-right">
                {cad(getTvq(getNetAmount(order)))}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                {tCart("shipping")}
              </TableCell>
              <TableCell className="text-right">{cad(order.shipping)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                {tCart("total")}
              </TableCell>
              <TableCell className="text-right">{cad(order.amount)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </>
  );
}
