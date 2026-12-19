"use client";

import { useTranslations } from "next-intl";
import type { IconType } from "react-icons";
import {
  LuHammer,
  LuLayoutDashboard,
  LuPackage,
  LuReceipt,
  LuTreePine,
  LuWrench,
} from "react-icons/lu";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type AdminRoute = {
  name: string;
  href: string;
  icon: IconType;
  exact?: boolean;
};

function useAdminRoutes() {
  const t = useTranslations("admin");
  const sales: AdminRoute[] = [
    {
      name: t("dashboard"),
      href: "/admin",
      icon: LuLayoutDashboard,
      exact: true,
    },
    { name: t("orders"), href: "/admin/orders", icon: LuReceipt },
  ];
  const catalog: AdminRoute[] = [
    { name: t("materials"), href: "/admin/materials", icon: LuTreePine },
    { name: t("hardwares"), href: "/admin/hardwares", icon: LuWrench },
    { name: t("products"), href: "/admin/products", icon: LuPackage },
  ];
  return { sales, catalog, all: [...sales, ...catalog], t };
}

function isCurrent(pathname: string, route: AdminRoute) {
  return route.exact ? pathname === route.href : pathname.startsWith(route.href);
}

const itemBase =
  "group flex h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors duration-200";
const itemActive =
  "bg-walnut text-walnut-foreground shadow-[0_10px_22px_-16px_rgb(34_26_20/0.9)] [&_svg]:text-amber";

export default function SidePanel(props: { className?: string }) {
  const { className } = props;
  const pathname = usePathname();
  const { sales, catalog, t } = useAdminRoutes();

  const renderGroup = (label: string, routes: AdminRoute[]) => (
    <div className="flex flex-col gap-1">
      <p className="px-3 pt-1.5 pb-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <ul className="flex flex-col gap-1">
        {routes.map((route) => {
          const current = isCurrent(pathname, route);
          const Icon = route.icon;
          return (
            <li key={route.href}>
              <Link
                href={route.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  itemBase,
                  "text-foreground/80 hover:bg-secondary hover:text-foreground",
                  current && itemActive,
                )}
              >
                <Icon
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                />
                <span className="truncate">{route.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <aside
      className={cn(
        "sticky top-20 flex max-h-[calc(100dvh-6rem)] w-full flex-col gap-4 self-start overflow-y-auto rounded-3xl border border-border/70 bg-card/70 p-3 shadow-[0_18px_40px_-32px_rgb(56_36_16/0.4)] backdrop-blur-sm lg:top-24",
        className,
      )}
    >
      <span className="kicker px-3 pt-2">
        <LuHammer className="size-3.5" aria-hidden="true" />
        {t("kicker")}
      </span>
      <nav aria-label={t("adminNav")} className="flex flex-col gap-3">
        {renderGroup(t("sales"), sales)}
        <div className="mx-3 h-px bg-border/70" />
        {renderGroup(t("catalog"), catalog)}
      </nav>
    </aside>
  );
}

// Compact horizontal pill row for phones, where the side panel is hidden
export function AdminMobileNav(props: { className?: string }) {
  const { className } = props;
  const pathname = usePathname();
  const { all, t } = useAdminRoutes();

  return (
    <nav
      aria-label={t("adminNav")}
      className={cn(
        "-mx-5 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <ul className="flex w-max items-center gap-1 rounded-full border border-border/70 bg-card/70 p-1.5">
        {all.map((route) => {
          const current = isCurrent(pathname, route);
          const Icon = route.icon;
          return (
            <li key={route.href}>
              <Link
                href={route.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
                  "text-foreground/75 hover:bg-secondary hover:text-foreground",
                  "aria-[current]:bg-walnut aria-[current]:text-walnut-foreground",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0",
                    current ? "text-amber" : "text-muted-foreground",
                  )}
                />
                {route.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
