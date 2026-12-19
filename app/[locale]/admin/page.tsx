export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Metrics from "./metrics";
import NetRevenueChart from "./net-revenue-chart";

export default async function AdminPage() {
  await requireAdmin();
  const t = await getTranslations("admin");

  const orders = (
    await prisma.clientOrder.findMany({
      where: { status: { not: "cancelled" } },
    })
  ).sort((a, b) => a.order_no - b.order_no);

  return (
    <div className="flex min-w-0 flex-auto flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="kicker">{t("overview")}</span>
        <h1 className="font-display text-4xl font-medium tracking-[-0.025em] lg:text-5xl">
          {t("dashboard")}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground lg:text-lg">
          {t("dashboardIntro")}
        </p>
      </header>
      <Metrics orders={orders} />
      <NetRevenueChart orders={orders} />
    </div>
  );
}
