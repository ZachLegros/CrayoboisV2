"use client";

import { useTranslations } from "next-intl";
import { FaUser } from "react-icons/fa";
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
          <FaUser />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin">{t("admin")}</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/orders">{t("myOrders")}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logout}>{t("logout")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
