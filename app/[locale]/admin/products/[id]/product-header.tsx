"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import DetailHeader from "../../detail-header";
import useAdminStore from "../../store";

export default function ProductHeader() {
  const { id } = useParams<{ id: string }>();
  const product = useAdminStore((state) => state.products[id] ?? null);
  const t = useTranslations("admin");

  return (
    <DetailHeader
      kicker={t("productDetailsKicker")}
      backHref="/admin/products"
      backLabel={t("backToProducts")}
      title={product?.name ?? t("products")}
    />
  );
}
