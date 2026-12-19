"use client";

import type { Product } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuCheck } from "react-icons/lu";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import ProductCard from "./product-card";

type Sort = "desc" | "asc";

const sortOptions: { value: Sort; key: "priceDescending" | "priceAscending" }[] = [
  { value: "desc", key: "priceDescending" },
  { value: "asc", key: "priceAscending" },
];

export default function ProductsGrid(props: { products: Product[] }) {
  const { products } = props;
  const t = useTranslations("products");
  const [sort, setSort] = useState<Sort>("desc");

  const sorted = useMemo(
    () =>
      [...products].sort((a, b) =>
        sort === "asc" ? a.price - b.price : b.price - a.price,
      ),
    [products, sort],
  );

  return (
    <div className="shell pt-6 pb-20 lg:pt-10 lg:pb-28">
      <PageHeader kicker={t("kicker")} title={t("title")} intro={t("intro")} />

      <div className="mt-8 flex flex-col gap-4 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between lg:mt-10">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">
            {t("countLabel", { count: sorted.length })}
          </span>
          <span
            aria-hidden
            className="hidden size-1 rounded-full bg-input sm:block"
          />
          <span>{t("handmade")}</span>
        </p>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <span
            id="sort-label"
            className="shrink-0 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
          >
            {t("sort")}
          </span>
          <div className="flex rounded-full border border-border/70 bg-card/85 p-1 shadow-[0_16px_32px_-28px_rgb(56_36_16/0.55)] sm:inline-flex">
            {sortOptions.map(({ value, key }) => {
              const active = sort === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSort(value)}
                  className={cn(
                    "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-250 sm:flex-none sm:px-3.5 sm:text-sm",
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_10px_20px_-14px_rgb(42_32_25/0.9)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <LuCheck
                      aria-hidden
                      className="hidden size-3.5 sm:block"
                      strokeWidth={3}
                    />
                  )}
                  {t(key)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:mt-12 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-16">
        {sorted.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} />
        ))}
      </ul>
    </div>
  );
}
