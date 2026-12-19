"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LuShoppingBag } from "react-icons/lu";
import { useCartStore } from "@/app/[locale]/cart/store";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function CartButton(props: { className?: string }) {
  const { cartState } = useCartStore();
  const t = useTranslations("nav");
  const count = cartState.items.reduce((acc, item) => acc + item.quantity, 0);
  const [bump, setBump] = useState(false);

  // Small pop when something is added
  useEffect(() => {
    if (count === 0) return;
    setBump(true);
    const id = window.setTimeout(() => setBump(false), 380);
    return () => window.clearTimeout(id);
  }, [count]);

  return (
    <Link
      href="/cart"
      className={cn(
        "group relative inline-flex h-11 items-center gap-2.5 rounded-full border border-border/80 bg-card/80 pr-4 pl-3.5 font-semibold text-sm text-foreground shadow-[0_8px_20px_-16px_rgb(56_36_16/0.6)] backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-foreground/40 hover:bg-card",
        props.className,
      )}
    >
      <span
        className={cn(
          "relative flex size-8 items-center justify-center rounded-full transition-colors duration-300",
          count > 0 ? "bg-ring text-white" : "bg-secondary text-foreground",
          bump && "animate-pop",
        )}
      >
        <LuShoppingBag className="size-[17px]" />
      </span>
      <span className="hidden sm:inline">{t("cart")}</span>
      {count > 0 && (
        <span className="min-w-5 rounded-full text-center text-sm font-bold tabular-nums">
          <span className="sr-only">: </span>
          {count}
        </span>
      )}
    </Link>
  );
}
