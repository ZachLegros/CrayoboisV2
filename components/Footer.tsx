"use client";

import { useTranslations } from "next-intl";
import { useLocalPrice } from "@/components/LocalPrice";
import { Link } from "@/i18n/navigation";
import { FREE_SHIPPING_QUANTITY, FREE_SHIPPING_SUBTOTAL } from "@/lib/pricing";

export default function Footer() {
  const t = useTranslations("footer");
  const { format } = useLocalPrice();
  const tNav = useTranslations("nav");

  const links = [
    { title: tNav("customOrder"), href: "/custom-order" },
    { title: tNav("products"), href: "/products" },
    { title: tNav("myOrders"), href: "/orders" },
    { title: tNav("contact"), href: "/contact" },
  ];

  return (
    <footer className="mt-auto border-t">
      <div className="shell flex flex-col gap-8 py-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-md">
          <p className="font-display text-lg font-semibold">{t("madeIn")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("freeShipping", {
              amount: format(FREE_SHIPPING_SUBTOTAL),
              count: FREE_SHIPPING_QUANTITY,
            })}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            © {new Date().getFullYear()} Crayobois
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          {links.map(({ title, href }) => (
            <li key={href}>
              <Link
                href={href}
                className="underline-offset-4 decoration-ring decoration-2 hover:underline"
              >
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
