export const dynamic = "force-dynamic";

import Image from "next/image";
import { getTranslations } from "next-intl/server";
import LocalPrice from "@/components/LocalPrice";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { sortByColor } from "@/lib/grain";
import prisma from "@/lib/prisma";
import Hero from "./_home/hero";
import ModelList from "./_home/model-list";
import WoodTray from "./_home/wood-tray";

export default async function HomePage() {
  const [materials, hardwares, products, t] = await Promise.all([
    prisma.material.findMany({ where: { enabled: true } }).then(sortByColor),
    prisma.hardware.findMany({
      where: { enabled: true },
      orderBy: [{ price: "asc" }, { name: "asc" }, { color: "asc" }],
    }),
    prisma.product.findMany({
      where: { quantity: { gt: 0 } },
      orderBy: { price: "desc" },
      take: 4,
    }),
    getTranslations("home"),
  ]);

  return (
    <>
      <Hero />
      {materials.length > 0 && (
        <WoodTray
          woods={materials.map(({ id, name, origin, price, image }) => ({
            id,
            name,
            origin,
            price,
            image,
          }))}
        />
      )}
      {hardwares.length > 0 && <ModelList hardwares={hardwares} />}

      <section className="shell grid items-center gap-8 py-20 lg:grid-cols-12 lg:gap-14 lg:py-32">
        <Image
          src="/DSC01677.jpg"
          alt={t("photoLabel")}
          width={542}
          height={363}
          className="w-full max-w-[542px] rounded-sm lg:col-span-6"
        />
        <div className="lg:col-span-6">
          <h2 className="font-display text-3xl font-medium leading-tight lg:text-4xl">
            {t("workshopTitle")}
          </h2>
          <p className="mt-5 max-w-prose text-lg leading-relaxed">
            {t("workshopText")}
          </p>
        </div>
      </section>

      {products.length > 0 && (
        <section className="shell pb-20 lg:pb-32">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <h2 className="font-display text-3xl font-medium leading-tight lg:text-4xl">
                {t("readyTitle")}
              </h2>
              <p className="mt-3 max-w-prose text-lg">{t("readyText")}</p>
            </div>
            <Button variant="outline" size="lg" asChild>
              <Link href="/products">{t("readyLink")}</Link>
            </Button>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id}>
                <Link href="/products" className="group block">
                  <Image
                    src={product.image}
                    alt=""
                    width={500}
                    height={500}
                    className="aspect-[4/5] w-full rounded-sm object-cover"
                  />
                  <span className="mt-3 block font-semibold decoration-ring decoration-2 underline-offset-4 group-hover:underline">
                    {product.name}
                  </span>
                  <span className="text-muted-foreground">
                    <LocalPrice amount={product.price} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
