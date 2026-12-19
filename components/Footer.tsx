"use client";

import { useTranslations } from "next-intl";
import {
  LuArrowRight,
  LuMail,
  LuPackage,
  LuPencilRuler,
  LuTruck,
} from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import { Link } from "@/i18n/navigation";
import { FREE_SHIPPING_QUANTITY, FREE_SHIPPING_SUBTOTAL } from "@/lib/pricing";
import { LatheRings } from "./LatheRings";
import Logo from "./Logo";
import { Button } from "./ui/button";

export default function Footer() {
  const t = useTranslations("footer");
  const { format } = useLocalPrice();
  const tNav = useTranslations("nav");

  const explore = [
    { title: tNav("customOrder"), href: "/custom-order" },
    { title: tNav("products"), href: "/products" },
    { title: tNav("contact"), href: "/contact" },
  ];
  const help = [
    { title: tNav("myOrders"), href: "/orders" },
    { title: tNav("login"), href: "/login" },
  ];

  return (
    <footer className="mt-auto pt-10">
      <div className="shell">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-walnut text-walnut-foreground">
          <div className="texture-grain pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-screen" />
          <LatheRings className="pointer-events-none absolute -right-24 -bottom-40 size-[30rem] text-amber/25 shadow-none sm:-right-10" />
          <div className="relative flex flex-col gap-10 px-6 py-12 sm:px-12 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="kicker text-amber">{t("ctaKicker")}</p>
              <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.025em]">
                {t("ctaTitle")}
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-walnut-foreground/75 sm:text-lg">
                {t("ctaText")}
              </p>
            </div>
            <Button size="lg" variant="white" asChild className="w-full sm:w-auto">
              <Link href="/custom-order">
                {t("ctaButton")}
                <LuArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {t("tagline")}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">{t("madeIn")}</p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-foreground/60 uppercase">
            {t("explore")}
          </p>
          <ul className="mt-4 flex flex-col gap-2.5">
            {explore.map(({ title, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="link-grow inline-flex items-center gap-2 text-[0.95rem] font-medium text-foreground/85 hover:text-foreground"
                >
                  {href === "/custom-order" && (
                    <LuPencilRuler className="size-4 text-ring" />
                  )}
                  {href === "/products" && (
                    <LuPackage className="size-4 text-ring" />
                  )}
                  {href === "/contact" && <LuMail className="size-4 text-ring" />}
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-foreground/60 uppercase">
            {t("help")}
          </p>
          <ul className="mt-4 flex flex-col gap-2.5">
            {help.map(({ title, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="link-grow inline-flex items-center gap-2 text-[0.95rem] font-medium text-foreground/85 hover:text-foreground"
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card/60 p-5">
          <span className="flex size-9 items-center justify-center rounded-full bg-ring/10 text-ring">
            <LuTruck className="size-[18px]" />
          </span>
          <p className="mt-3 text-[0.95rem] leading-snug font-medium text-foreground">
            {t("freeShipping", {
              amount: format(FREE_SHIPPING_SUBTOTAL),
              count: FREE_SHIPPING_QUANTITY,
            })}
          </p>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="shell flex flex-col gap-2 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Crayobois. {t("rights")}
          </p>
          <p className="font-display italic">{t("madeIn")}</p>
        </div>
      </div>
    </footer>
  );
}
