"use client";

import { useTranslations } from "next-intl";
import { LuLogOut, LuPackage, LuShield } from "react-icons/lu";
import { useUserStore } from "@/app/user-store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { Button } from "./ui/button";
import { useLogout } from "./useLogout";

export default function AuthButton() {
  const { user } = useUserStore();
  const logout = useLogout();
  const t = useTranslations("nav");

  if (!user)
    return (
      <Button variant="ghost" asChild>
        <Link href="/login">{t("login")}</Link>
      </Button>
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={t("account")}>
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary font-display text-sm font-semibold uppercase">
            {user.email.slice(0, 1)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52 rounded-2xl p-1.5">
        <DropdownMenuLabel className="truncate text-xs text-muted-foreground">
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin" className="gap-2">
              <LuShield className="size-4" />
              {t("admin")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/orders" className="gap-2">
            <LuPackage className="size-4" />
            {t("myOrders")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logout} className="gap-2">
          <LuLogOut className="size-4" />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
