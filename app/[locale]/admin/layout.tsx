import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LuArrowLeft, LuHammer } from "react-icons/lu";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth";
import SidePanel, { AdminMobileNav } from "./side-panel";

export default async function Layout(props: { children: ReactNode }) {
  const { children } = props;
  // Pages still check this themselves: a layout is not always rendered again
  await requireAdmin();
  const t = await getTranslations("admin");

  return (
    <div className="shell grid min-h-[calc(100dvh-4rem)] flex-auto grid-cols-1 gap-6 py-6 md:grid-cols-admin-panel md:gap-8 lg:min-h-[calc(100dvh-4.5rem)] lg:py-8">
      <SidePanel className="hidden md:flex" />
      <div className="flex min-w-0 flex-auto flex-col gap-5 md:gap-6">
        <div className="flex items-center justify-between gap-3">
          <span className="kicker md:hidden">
            <LuHammer className="size-3.5" aria-hidden="true" />
            {t("kicker")}
          </span>
          <Link
            href="/"
            className="ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-4 text-sm font-medium text-foreground/80 backdrop-blur-sm transition-colors hover:border-foreground/40 hover:bg-card hover:text-foreground"
          >
            <LuArrowLeft className="size-4" aria-hidden="true" />
            {t("backToSite")}
          </Link>
        </div>
        <AdminMobileNav className="md:hidden" />
        <div className="flex min-w-0 flex-auto flex-col">{children}</div>
      </div>
    </div>
  );
}
