export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import OrdersTable from "./orders-table";

export default async function AdminOrders() {
  await requireAdmin();
  const t = await getTranslations("admin");

  const orders = await prisma.clientOrder.findMany();

  return (
    <div className="flex min-w-0 flex-auto flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="kicker">{t("sales")}</span>
          <h1 className="font-display text-4xl font-medium tracking-[-0.025em] lg:text-5xl">
            {t("orders")}
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            {t("ordersDescription")}
          </p>
        </div>
      </header>

      {orders.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-muted-foreground">
          {t("noOrders")}
        </p>
      ) : (
        <div className="flex h-0 min-h-[24rem] flex-auto flex-col overflow-auto rounded-3xl border border-border/70 bg-card shadow-[0_24px_50px_-38px_rgb(56_36_16/0.45)]">
          <OrdersTable orders={orders} />
        </div>
      )}
    </div>
  );
}
