export const dynamic = "force-dynamic";

import Image from "next/image";
import { getTranslations } from "next-intl/server";
import LocalPrice from "@/components/LocalPrice";
import { findKit } from "@/components/three/kits";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { sortByColor } from "@/lib/grain";
import prisma from "@/lib/prisma";
import { featurePens, featureWoods } from "./_home/featured";
import Hero from "./_home/hero";
import WorkshopVideo from "./_home/workshop-video";

const STEPS = [
  { n: "01", title: "step1Title", text: "step1Text" },
  { n: "02", title: "step2Title", text: "step2Text" },
  { n: "03", title: "step3Title", text: "step3Text" },
] as const;

const randomIndex = (length: number) => Math.floor(Math.random() * length);
const pickRandom = <T,>(items: T[]) => items.at(randomIndex(items.length));

export default async function HomePage() {
  const [materials, hardwares, products, t] = await Promise.all([
    prisma.material.findMany({ where: { enabled: true } }).then(sortByColor),
    prisma.hardware.findMany({
      where: { enabled: true },
      orderBy: { price: "asc" },
    }),
    prisma.product.findMany({
      where: { quantity: { gt: 0 } },
      orderBy: { price: "desc" },
      take: 4,
    }),
    getTranslations("home"),
  ]);

  // Every visit opens on another pen, chosen here so that the browser renders the
  // same one. Only the pens that have a 3D model: no razors or mechanical pencils.
  const pens = hardwares.filter(
    (hardware) => findKit(hardware) && !/portemine/i.test(hardware.name),
  );
  const hardware = pickRandom(featurePens(pens)) ?? hardwares.at(0);
  const woods = featureWoods(materials);
  // Away from the ends of the rack, which would leave half of it empty
  const margin = Math.min(3, Math.floor((woods.length - 1) / 2));
  const initialIndex = Math.max(0, margin + randomIndex(woods.length - margin * 2));

  return (
    <>
      {hardware && (
        <Hero
          hardware={hardware}
          initialIndex={initialIndex}
          woodCount={materials.length}
          woods={woods.map(({ id, name, origin, price, image }) => ({
            id,
            name,
            origin,
            price,
            image,
          }))}
        />
      )}

      {/* Workshop */}
      <section className="py-20 lg:py-28">
        <div className="shell grid items-start gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <WorkshopVideo />
          </div>
          <div className="lg:col-span-5 lg:pt-4">
            <div>
              <h2 className="mt-4 font-display text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.04] font-medium tracking-[-0.025em]">
                {t("workshopTitle")}
              </h2>
              <p className="mt-5 max-w-prose text-lg leading-relaxed text-muted-foreground">
                {t("quote")}
              </p>
            </div>

            <ol
              aria-label={t("stepsLabel")}
              className="relative mt-10 flex flex-col gap-8"
            >
              {/* connecting line between the serif numerals */}
              <span
                aria-hidden
                className="absolute top-4 bottom-6 left-[1.15rem] w-px bg-gradient-to-b from-ring/50 via-border to-transparent"
              />
              {STEPS.map((step) => (
                <li key={step.n} className="relative flex gap-5">
                  <span className="relative z-10 flex size-[2.3rem] shrink-0 items-center justify-center rounded-full border border-ring/25 bg-cream font-display text-[0.95rem] font-semibold text-ring shadow-[0_8px_18px_-12px_rgb(168_69_10/0.7)] tabular-nums">
                    {step.n}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="font-display text-2xl leading-none font-medium tracking-[-0.015em]">
                      {t(step.title)}
                    </h3>
                    <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">
                      {t(step.text)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Ready-made */}
      {products.length > 0 && (
        <section className="relative pb-20 lg:pb-28">
          <div className="shell">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-border/70 pt-10 lg:pt-14">
              <div className="max-w-2xl">
                <h2 className="mt-4 font-display text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.04] font-medium tracking-[-0.025em]">
                  {t("readyTitle")}
                </h2>
                <p className="mt-4 max-w-prose text-lg text-muted-foreground">
                  {t("readyText")}
                </p>
              </div>
              <Button variant="outline" size="lg" asChild>
                <Link href="/products">{t("readyLink")}</Link>
              </Button>
            </div>

            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-14 lg:grid-cols-4 lg:gap-x-6">
              {products.map((product) => (
                <li key={product.id}>
                  <Link href="/products" className="group block">
                    <div className="overflow-hidden rounded-3xl border border-border/60 bg-card">
                      <Image
                        src={product.image}
                        alt=""
                        width={500}
                        height={500}
                        className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-4 flex items-start justify-between gap-3 px-1">
                      <h3 className="font-display text-lg leading-snug font-medium tracking-[-0.01em] decoration-ring decoration-2 underline-offset-4 group-hover:underline lg:text-xl">
                        {product.name}
                      </h3>
                      <span className="mt-0.5 shrink-0 text-sm font-semibold text-muted-foreground tabular-nums group-hover:text-foreground lg:text-base">
                        <LocalPrice amount={product.price} />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
