"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import DetailHeader from "../../detail-header";
import useAdminStore from "../../store";

export default function MaterialHeader() {
  const { id } = useParams<{ id: string }>();
  const material = useAdminStore((state) => state.materials[id] ?? null);
  const t = useTranslations("admin");

  return (
    <DetailHeader
      kicker={t("materialDetailsKicker")}
      backHref="/admin/materials"
      backLabel={t("backToMaterials")}
      title={material?.name ?? t("materials")}
    />
  );
}
