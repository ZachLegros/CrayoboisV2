"use client";

import type { Product } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductCard from "./product-card";

export default function ProductsGrid(props: { products: Product[] }) {
  const { products } = props;
  const t = useTranslations("products");
  const [sort, setSort] = useState("desc");

  const sorted = useMemo(
    () =>
      [...products].sort((a, b) =>
        sort === "asc" ? a.price - b.price : b.price - a.price,
      ),
    [products, sort],
  );

  return (
    <div className="shell py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-6xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-lg">{t("intro")}</p>
        </div>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-auto gap-2" aria-label={t("sort")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">{t("priceDescending")}</SelectItem>
            <SelectItem value="asc">{t("priceAscending")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-12 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14">
        {sorted.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </ul>
    </div>
  );
}
