export const dynamic = "force-dynamic";

import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { LatheRings } from "@/components/LatheRings";
import LocalPrice from "@/components/LocalPrice";
import Reveal from "@/components/motion/Reveal";
import { findKit } from "@/components/three/kits";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { sortByColor } from "@/lib/grain";
import prisma from "@/lib/prisma";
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
  const hardware = pickRandom(pens) ?? hardwares.at(0);
  // Away from the ends of the rack, which would leave half of it empty
  const margin = Math.min(5, Math.floor((materials.length - 1) / 2));
  const initialIndex = Math.max(
    0,
    margin + randomIndex(materials.length - margin * 2),
  );

  const marqueeItems = t("marquee")
    .split("—")
    .map((s) => s.trim())
    .filter(Boolean);
  const marquee = marqueeItems.length ? marqueeItems : [t("marquee")];

  return (
    <>
      {hardware && (
        <Hero
          hardware={hardware}
          initialIndex={initialIndex}
          woods={materials.map(({ id, name, origin, price, image }) => ({
            id,
            name,
            origin,
            price,
            image,
          }))}
        />
      )}

      {/* Marquee band */}
      <section
        aria-label={t("marqueeLabel")}
        className="group/marquee relative overflow-hidden border-y border-walnut/60 bg-walnut py-4 text-walnut-foreground lg:py-5"
      >
        <div
          aria-hidden
          className="texture-grain pointer-events-none absolute inset-0 opacity-[0.13] mix-blend-overlay"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-walnut to-transparent lg:w-28"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-walnut to-transparent lg:w-28"
        />
        <div className="flex w-max animate-marquee items-center group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1 ? true : undefined}
              className="flex shrink-0 items-center"
            >
              {[0, 1, 2].flatMap((rep) =>
                marquee.map((item) => (
                  <span
                    key={`${rep}-${item}`}
                    className="flex shrink-0 items-center"
                  >
                    <span className="px-5 font-display text-xl tracking-[-0.01em] text-walnut-foreground/95 italic lg:px-7 lg:text-2xl">
                      {item}
                    </span>
                    <svg
                      aria-hidden
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      className="shrink-0 text-amber"
                    >
                      <path
                        d="M7 0l1.8 5.2L14 7l-5.2 1.8L7 14l-1.8-5.2L0 7l5.2-1.8z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                )),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Workshop */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <LatheRings
          count={18}
          className="absolute top-8 -right-24 -z-10 size-[30rem] text-ring/18 lg:-right-10 lg:size-[40rem]"
        />
        <div className="shell grid items-start gap-14 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-7">
            <WorkshopVideo />
          </Reveal>
          <div className="lg:col-span-5 lg:pt-4">
            <Reveal>
              <p className="kicker">
                <span className="h-px w-7 bg-ring" aria-hidden />
                {t("workshopKicker")}
              </p>
              <h2 className="mt-4 font-display text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.04] font-medium tracking-[-0.025em]">
                {t("workshopTitle")}
              </h2>
              <p className="mt-5 max-w-prose text-lg leading-relaxed text-muted-foreground">
                {t("workshopText")}
              </p>
            </Reveal>

            <ol
              aria-label={t("stepsLabel")}
              className="relative mt-10 flex flex-col gap-8"
            >
              {/* connecting line between the serif numerals */}
              <span
                aria-hidden
                className="absolute top-4 bottom-6 left-[1.15rem] w-px bg-gradient-to-b from-ring/50 via-border to-transparent"
              />
              {STEPS.map((step, i) => (
                <Reveal
                  as="li"
                  key={step.n}
                  delay={i * 110}
                  className="relative flex gap-5"
                >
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
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Ready-made */}
      {products.length > 0 && (
        <section className="relative pb-20 lg:pb-28">
          <div className="shell">
            <Reveal className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-border/70 pt-10 lg:pt-14">
              <div className="max-w-2xl">
                <p className="kicker">
                  <span className="h-px w-7 bg-ring" aria-hidden />
                  {t("readyKicker")}
                </p>
                <h2 className="mt-4 font-display text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.04] font-medium tracking-[-0.025em]">
                  {t("readyTitle")}
                </h2>
                <p className="mt-4 max-w-prose text-lg text-muted-foreground">
                  {t("readyText")}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-cream/70 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-moss opacity-60" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-moss" />
                  </span>
                  {t("readyCount", { count: products.length })}
                </span>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/products">{t("readyLink")}</Link>
                </Button>
              </div>
            </Reveal>

            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-14 lg:grid-cols-4 lg:gap-x-6">
              {products.map((product, i) => (
                <Reveal as="li" key={product.id} delay={i * 90}>
                  <Link href="/products" className="group block">
                    <div className="relative overflow-hidden rounded-[1.6rem] border border-border/60 bg-card shadow-[0_26px_48px_-36px_rgb(56_36_16/0.5)] transition-[transform,box-shadow] duration-500 ease-out group-hover:-translate-y-1.5 group-hover:shadow-[0_40px_60px_-34px_rgb(56_36_16/0.55)]">
                      <Image
                        src={product.image}
                        alt=""
                        width={500}
                        height={500}
                        className="aspect-[4/5] w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
                      />
                      {/* warm wash that deepens on hover */}
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-walnut/55 via-walnut/0 to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-95"
                      />
                      <span className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full border border-white/40 bg-cream/90 text-primary opacity-0 shadow-[0_10px_20px_-12px_rgb(0_0_0/0.6)] backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 translate-y-1.5">
                        <svg
                          aria-hidden
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M7 17L17 7" />
                          <path d="M8 7h9v9" />
                        </svg>
                      </span>
                      <span className="absolute inset-x-3 bottom-3 flex translate-y-1 items-center justify-between gap-2 rounded-full bg-cream/92 px-3.5 py-2 opacity-0 shadow-[0_12px_24px_-14px_rgb(0_0_0/0.6)] backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        <span className="text-xs font-semibold text-foreground">
                          {t("readyView")}
                        </span>
                        <span className="font-display text-sm font-medium text-ring tabular-nums">
                          <LocalPrice amount={product.price} />
                        </span>
                      </span>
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
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Closing quote + CTA */}
      <section className="relative overflow-hidden border-t border-border/70 bg-cream/65">
        <div
          aria-hidden
          className="texture-grain pointer-events-none absolute inset-0 opacity-[0.35] mix-blend-multiply"
        />
        <LatheRings
          count={20}
          className="absolute -bottom-40 -left-32 -z-0 size-[34rem] text-ring/15 lg:size-[44rem]"
        />
        <LatheRings
          count={14}
          className="absolute -top-36 -right-24 -z-0 size-[26rem] text-amber/25 lg:size-[34rem]"
        />
        <div className="shell relative grid items-center gap-12 py-20 lg:grid-cols-12 lg:gap-16 lg:py-28">
          <Reveal className="lg:col-span-7">
            <span
              aria-hidden
              className="block font-display text-[5.5rem] leading-[0.55] text-ring/80 select-none lg:text-[7rem]"
            >
              “
            </span>
            <blockquote className="mt-3 max-w-3xl font-display text-[clamp(1.75rem,3.2vw,3rem)] leading-[1.12] font-medium tracking-[-0.02em] text-foreground">
              {t("quote")}
            </blockquote>
            <figcaption className="mt-7 flex items-center gap-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              <span aria-hidden className="h-px w-8 bg-ring" />
              {t("quoteAuthor")}
            </figcaption>
          </Reveal>

          <Reveal delay={140} className="lg:col-span-5">
            <div className="panel relative overflow-hidden rounded-[2rem] p-7 lg:p-9">
              <div
                aria-hidden
                className="pointer-events-none absolute -top-16 -right-16 size-44 rounded-full bg-amber/15 blur-2xl"
              />
              <p className="kicker">
                <span className="h-px w-7 bg-ring" aria-hidden />
                {t("closingKicker")}
              </p>
              <h2 className="mt-4 font-display text-[clamp(1.6rem,2.4vw,2.25rem)] leading-[1.08] font-medium tracking-[-0.02em]">
                {t("closingTitle")}
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {t("closingText")}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button size="lg" variant="cedar" asChild>
                  <Link href="/custom-order">{t("closingCta")}</Link>
                </Button>
                <Link
                  href="/products"
                  className="link-grow inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-foreground/80 hover:text-foreground"
                >
                  {t("heroCtaSecondary")}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
