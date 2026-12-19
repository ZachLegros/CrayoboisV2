"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import DetailHeader from "../../detail-header";
import useAdminStore from "../../store";

export default function HardwareHeader() {
  const { id } = useParams<{ id: string }>();
  const hardware = useAdminStore((state) => state.hardwares[id] ?? null);
  const t = useTranslations("admin");

  return (
    <DetailHeader
      kicker={t("hardwareDetailsKicker")}
      backHref="/admin/hardwares"
      backLabel={t("backToHardwares")}
      title={hardware?.name ?? t("hardwares")}
    />
  );
}
