export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";
import { LuPenTool } from "react-icons/lu";
import { PageHeader } from "@/components/PageHeader";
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
      <div className="shell pt-6 pb-20 lg:pt-10 lg:pb-28">
        <PageHeader
          kicker={t("kicker")}
          title={t("allSold")}
          intro={t("allSoldHint")}
        >
          <Button
            size="lg"
            variant="cedar"
            className="mt-2 gap-2 self-start"
            asChild
          >
            <Link href="/custom-order">
              <LuPenTool aria-hidden className="size-[18px]" />
              {t("orderCustom")}
            </Link>
          </Button>
        </PageHeader>
      </div>
    );

  return <ProductsGrid products={products} />;
}
