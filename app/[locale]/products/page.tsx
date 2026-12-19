export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import prisma from "@/lib/prisma";
import ProductsGrid from "./products-grid";

export async function generateMetadata() {
  const t = await getTranslations("products");
  return { title: `${t("title")} | Crayobois` };
}

export default async function ProductsPage() {
  const [products, t] = await Promise.all([
    prisma.product.findMany({ where: { quantity: { gt: 0 } } }),
    getTranslations("products"),
  ]);

  if (products.length === 0)
    return (
      <div className="shell py-20">
        <h1 className="font-display text-4xl font-medium">{t("allSold")}</h1>
        <p className="mt-4 text-lg">{t("allSoldHint")}</p>
        <Button size="lg" className="mt-8" asChild>
          <Link href="/custom-order">{t("orderCustom")}</Link>
        </Button>
      </div>
    );

  return <ProductsGrid products={products} />;
}
