export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";
import { sortByColor } from "@/lib/grain";
import prisma from "@/lib/prisma";
import Bench from "./bench";

export async function generateMetadata() {
  const t = await getTranslations("customOrder");
  return { title: `${t("title")} | Crayobois` };
}

export default async function CustomOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ wood?: string; model?: string }>;
}) {
  const [{ wood, model }, materials, hardwares, t] = await Promise.all([
    searchParams,
    prisma.material.findMany({ where: { enabled: true } }).then(sortByColor),
    prisma.hardware.findMany({
      where: { enabled: true },
      orderBy: [{ price: "asc" }, { name: "asc" }, { color: "asc" }],
    }),
    getTranslations("customOrder"),
  ]);

  if (materials.length === 0 || hardwares.length === 0)
    return (
      <p className="shell py-20 font-display text-3xl font-medium">
        {t("unavailable")}
      </p>
    );

  return (
    <Bench
      materials={materials}
      hardwares={hardwares}
      initialMaterialId={wood}
      initialHardwareId={model}
    />
  );
}
