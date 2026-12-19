"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function SidePanel(props: { className?: string }) {
  const { className } = props;
  const pathname = usePathname();
  const t = useTranslations("admin");

  const routes = [
    { name: t("dashboard"), href: "/admin" },
    { name: t("orders"), href: "/admin/orders" },
    { name: t("materials"), href: "/admin/materials" },
    { name: t("hardwares"), href: "/admin/hardwares" },
    { name: t("products"), href: "/admin/products" },
  ];

  const isCurrent = (href: string) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href);

  return (
    <nav className={className}>
      <ul className="flex w-full flex-col gap-1">
        {routes.map(({ name, href }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent(href) ? "page" : undefined}
              className={cn(
                "block rounded-full px-4 py-2 font-medium transition-colors hover:bg-card",
                "aria-[current]:bg-primary aria-[current]:text-primary-foreground",
              )}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
