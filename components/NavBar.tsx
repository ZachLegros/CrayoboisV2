"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LuMenu } from "react-icons/lu";
import useUserStore from "@/app/user-store";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import AuthButton from "./AuthButton";
import CartButton from "./CartButton";
import { LanguageToggle } from "./LanguageToggle";
import Logo from "./Logo";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTitle } from "./ui/sheet";
import { useLogout } from "./useLogout";

type NavItem = { title: string; href: string; exact?: boolean };

export default function NavBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, fetchUser } = useUserStore();
  const t = useTranslations("nav");
  const tHome = useTranslations("home");

  useEffect(() => {
    if (!user) fetchUser();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const items: NavItem[] = [
    { title: t("customOrder"), href: "/custom-order" },
    { title: t("products"), href: "/products" },
    { title: t("contact"), href: "/contact" },
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "border-b border-border/70 bg-background/82 shadow-[0_10px_30px_-24px_rgb(56_36_16/0.5)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {t("skipToContent")}
      </a>
      <div className="shell flex h-16 items-center gap-2 lg:h-[4.5rem]">
        <Logo className="mr-auto lg:mr-10" />
        <nav aria-label={t("menu")} className="mr-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-1 lg:flex">
          <LanguageToggle />
          <AuthButton />
        </div>
        <CartButton className="ml-1" />
        <Button
          size="icon"
          variant="ghost"
          className="-mr-2 lg:hidden"
          aria-label={t("menu")}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(true)}
        >
          <LuMenu className="size-5" />
        </Button>
      </div>
      <MobileMenu
        items={items}
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        brandLine={tHome("kicker")}
      />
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
        "relative inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium text-foreground/75 transition-colors duration-200 hover:bg-card/70 hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-[inset_0_0_0_1px_var(--border)]",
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
  brandLine: string;
}) {
  const { items, isOpen, onOpenChange, brandLine } = props;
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
        side="right"
        className="flex w-full flex-col gap-8 overflow-y-auto border-l-0 bg-background sm:max-w-md"
        aria-describedby={undefined}
      >
        <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
        <div className="flex h-10 items-center">
          <Logo />
        </div>
        <p className="kicker -mt-4">{brandLine}</p>
        <ul className="flex flex-col gap-1">
          {[...items, ...accountItems].map((item, i) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={close}
                className="group flex items-baseline gap-4 rounded-2xl px-3 py-2.5 transition-colors hover:bg-card"
              >
                <span className="w-6 font-display text-sm text-ring tabular-nums">
                  0{i + 1}
                </span>
                <span className="font-display text-3xl font-medium tracking-[-0.02em]">
                  {item.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {user?.isAdmin && (
          <div>
            <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t("admin")}
            </p>
            <ul className="flex flex-col gap-1 text-base">
              {adminItems.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    onClick={close}
                    className="h-auto px-3 py-1.5"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 border-t border-border/70 pt-4">
          <LanguageToggle />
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
