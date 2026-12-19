"use client";

import { useTranslations } from "next-intl";
import { useCartStore } from "@/app/[locale]/cart/store";
import { Link } from "@/i18n/navigation";
import { Button } from "./ui/button";

export default function CartButton() {
  const { cartState } = useCartStore();
  const t = useTranslations("nav");
  const count = cartState.items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <Button variant={count > 0 ? "default" : "outline"} asChild>
      <Link href="/cart">
        {t("cart")}
        {count > 0 && (
          <span className="ml-2 tabular-nums">
            <span className="sr-only">: </span>
            {count}
          </span>
        )}
      </Link>
    </Button>
  );
}
