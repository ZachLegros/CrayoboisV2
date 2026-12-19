"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import PenStage from "@/components/three/PenStage";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { catalogName } from "@/lib/catalog-names";
import WoodRack from "./wood-rack";
import "./home.css";

export type Wood = {
  id: string;
  name: string;
  origin: string;
  price: number;
  image: string;
};

export type HeroHardware = {
  id: string;
  name: string;
  color: string;
  image: string;
};

const arrow =
  "flex size-11 items-center justify-center rounded-full border border-input/70 transition-colors hover:bg-primary hover:text-primary-foreground disabled:pointer-events-none disabled:opacity-35";

export default function Hero(props: {
  woods: Wood[];
  hardware: HeroHardware;
  initialIndex: number;
  // In the whole catalog, not only the ones shown here
  woodCount: number;
}) {
  const { woods, hardware, initialIndex, woodCount } = props;
  const t = useTranslations("home");
  const locale = useLocale();
  const { format } = useLocalPrice();
  const [index, setIndex] = useState(initialIndex);
  const wood = woods.at(index) ?? woods[0];

  if (!wood) return null;

  const [titleLead, titleAccent] = (() => {
    const lines = t("title").split("\n");
    return [lines[0] ?? "", lines.slice(1).join(" ") || t("titleAccent")];
  })();

  const origin =
    wood.origin && wood.origin !== "Inconnu"
      ? locale === "fr"
        ? `Origine : ${catalogName(wood.origin, locale)}`
        : `Origin: ${catalogName(wood.origin, locale)}`
      : null;

  return (
    <section className="relative overflow-hidden">
      {/* Soft warm wash behind the stage */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-16 -z-10 h-[78svh] min-h-[34rem]"
        style={{
          background:
            "radial-gradient(52% 46% at 50% 46%, color-mix(in oklab, var(--amber) 26%, transparent) 0%, transparent 72%), radial-gradient(34% 38% at 80% 22%, color-mix(in oklab, var(--ring) 11%, transparent) 0%, transparent 70%), radial-gradient(30% 34% at 14% 62%, color-mix(in oklab, var(--moss) 13%, transparent) 0%, transparent 70%)",
        }}
      />

      <div className="shell relative pt-4 lg:pt-5">
        {/* Hero copy */}
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p
              className="hero-rise kicker"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              <span className="h-px w-7 bg-ring" aria-hidden />
              {t("kicker")}
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.3rem,min(5.4vw,8svh),4.9rem)] leading-[0.98] font-medium tracking-[-0.03em]">
              <span
                className="hero-line block"
                style={{ "--i": 1 } as React.CSSProperties}
              >
                {titleLead}
              </span>
              <span
                className="hero-line hero-line-accent block text-ring italic"
                style={{ "--i": 2 } as React.CSSProperties}
              >
                {titleAccent}
              </span>
            </h1>
          </div>
          <div className="lg:col-span-4 lg:pb-2">
            <p
              className="hero-rise max-w-md text-lg leading-snug text-muted-foreground lg:text-xl"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              {t.rich("intro", {
                count: woodCount,
                all: (chunks) => (
                  <Link
                    href="/custom-order"
                    className="text-foreground underline decoration-ring/50 underline-offset-4 hover:decoration-ring"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
        </div>
      </div>

      {/* The stage */}
      <div className="relative mx-auto mt-2 w-full max-w-[96rem] px-1 sm:px-6">
        <div
          className="group/stage hero-stage-in relative mx-auto h-[25svh] max-h-[25rem] min-h-[11.5rem] w-full sm:h-[28svh]"
          style={{ "--i": 4 } as React.CSSProperties}
        >
          <PenStage
            grain={getGrainUrl(wood.image)}
            hardware={hardware}
            spinKey={`${wood.id}:${index}`}
            interactive
            autoRotate
            mode="auto"
            label={t("penLabel", { wood: catalogName(wood.name, locale) })}
            className="h-full w-full"
          />

          {/* Hint chip */}
          <p className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full opacity-0 transition-opacity duration-300 group-focus-within/stage:opacity-100 group-hover/stage:opacity-100 border border-border/70 bg-cream/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-[0_8px_24px_-16px_rgb(56_36_16/0.5)] backdrop-blur-md sm:inline-flex">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className="text-ring"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
            {t("heroDrag")}
          </p>
        </div>
      </div>

      {/* Wood display */}
      <div
        className="hero-rise relative mt-2"
        style={{ "--i": 5 } as React.CSSProperties}
      >
        <WoodRack woods={woods} index={index} onChange={setIndex} />
      </div>

      {/* Selected wood + actions */}
      <div className="shell relative pb-6 lg:pb-7">
        <div
          className="hero-rise flex flex-col gap-4 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-8"
          style={{ "--i": 6 } as React.CSSProperties}
        >
          <div className="min-w-0">
            <div key={wood.id} className="wood-swap">
              <p className="font-display text-[clamp(1.4rem,2.2vw,2rem)] leading-tight font-medium tracking-[-0.02em]">
                {catalogName(wood.name, locale)}
              </p>
              <p className="mt-0.5 text-[0.95rem] text-muted-foreground">
                {origin && (
                  <>
                    <span>{origin}</span>
                    <span aria-hidden className="mx-2 text-border">
                      ·
                    </span>
                  </>
                )}
                <span className="font-medium text-foreground">
                  {t("woodPrice", { price: format(wood.price) })}
                </span>
              </p>
            </div>
          </div>
          {/* Under the chosen sample. Touch screens swipe instead. */}
          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              aria-label={t("previousWood")}
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
              className={arrow}
            >
              <LuArrowLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              aria-label={t("nextWood")}
              disabled={index === woods.length - 1}
              onClick={() => setIndex(index + 1)}
              className={arrow}
            >
              <LuArrowRight aria-hidden className="size-5" />
            </button>
          </div>
          <Button
            size="lg"
            variant="cedar"
            className="h-12 px-6 text-[0.95rem] sm:justify-self-end"
            asChild
          >
            <Link href={`/custom-order?wood=${wood.id}&model=${hardware.id}`}>
              {t("makePen")}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
