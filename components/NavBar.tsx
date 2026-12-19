"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { FaBars } from "react-icons/fa";
import useUserStore from "@/app/user-store";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import AuthButton from "./AuthButton";
import CartButton from "./CartButton";
import { LanguageToggle } from "./LanguageToggle";
import Logo from "./Logo";
import { ModeToggle } from "./ModeToggle";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTitle } from "./ui/sheet";
import { useLogout } from "./useLogout";

type NavItem = { title: string; href: string; exact?: boolean };

export default function NavBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, fetchUser } = useUserStore();
  const t = useTranslations("nav");

  useEffect(() => {
    if (!user) fetchUser();
  }, []);

  const items: NavItem[] = [
    { title: t("customOrder"), href: "/custom-order" },
    { title: t("products"), href: "/products" },
    { title: t("contact"), href: "/contact" },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 bg-background">
      <div className="shell flex h-full items-center gap-2">
        <Logo className="mr-auto lg:mr-8" />
        <nav className="mr-auto hidden lg:block">
          <ul className="flex gap-7">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center lg:flex">
          <LanguageToggle />
          <ModeToggle />
          <AuthButton />
        </div>
        <CartButton />
        <Button
          size="icon"
          variant="ghost"
          className="-mr-2 lg:hidden"
          aria-label={t("menu")}
          onClick={() => setIsMenuOpen(true)}
        >
          <FaBars className="text-lg" />
        </Button>
      </div>
      <MobileMenu items={items} isOpen={isMenuOpen} onOpenChange={setIsMenuOpen} />
    </header>
  );
}

function NavLink(props: {
  item: NavItem;
  className?: string;
  onClick?: () => void;
}) {
  const { item, className, onClick } = props;
  const pathname = usePathname();
  const isCurrent = item.exact
    ? pathname === item.href
    : pathname.startsWith(item.href);

  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={isCurrent ? "page" : undefined}
      className={cn(
        "font-semibold decoration-ring decoration-2 underline-offset-8 hover:underline aria-[current]:underline",
        className,
      )}
    >
      {item.title}
    </Link>
  );
}

function MobileMenu(props: {
  items: NavItem[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const { items, isOpen, onOpenChange } = props;
  const { user } = useUserStore();
  const logout = useLogout();
  const t = useTranslations("nav");
  const close = () => onOpenChange(false);

  const accountItems: NavItem[] = user
    ? [{ title: t("myOrders"), href: "/orders" }]
    : [{ title: t("login"), href: "/login" }];

  const adminItems: NavItem[] = [
    { title: t("dashboard"), href: "/admin", exact: true },
    { title: t("orders"), href: "/admin/orders" },
    { title: t("materials"), href: "/admin/materials" },
    { title: t("hardwares"), href: "/admin/hardwares" },
    { title: t("adminProducts"), href: "/admin/products" },
  ];

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        className="flex w-full flex-col gap-8 overflow-y-auto"
        aria-describedby={undefined}
      >
        <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
        <ul className="mt-10 flex flex-col gap-3 font-display text-3xl">
          {[...items, ...accountItems].map((item) => (
            <li key={item.href}>
              <NavLink item={item} onClick={close} />
            </li>
          ))}
        </ul>
        {user?.isAdmin && (
          <div>
            <p className="mb-2 text-muted-foreground">{t("admin")}</p>
            <ul className="flex flex-col gap-2 text-lg">
              {adminItems.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} onClick={close} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="-ml-5 mt-auto flex items-center">
          <LanguageToggle />
          <ModeToggle />
          {user && (
            <Button
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                logout();
                close();
              }}
            >
              {t("logout")}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
