"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import PenStage from "@/components/three/PenStage";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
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

const RINGS = [22, 28.5, 35, 41.5, 48, 54.5, 61, 67.5, 74, 80.5, 87, 93.5];

export default function Hero(props: {
  woods: Wood[];
  hardware: HeroHardware;
  handmadeShare: number;
}) {
  const { woods, hardware, handmadeShare } = props;
  const t = useTranslations("home");
  const locale = useLocale();
  const { format } = useLocalPrice();
  const [index, setIndex] = useState(() => Math.floor(woods.length * 0.24));
  const wood = woods.at(index) ?? woods[0];

  if (!wood) return null;

  const [titleLead, titleAccent] = (() => {
    const lines = t("title").split("\n");
    return [lines[0] ?? "", lines.slice(1).join(" ") || t("titleAccent")];
  })();

  const origin =
    wood.origin && wood.origin !== "Inconnu"
      ? locale === "fr"
        ? `Origine : ${wood.origin}`
        : `Origin: ${wood.origin}`
      : null;

  const facts = [
    { value: String(woods.length), label: t("heroStatWoods") },
    {
      value: `${new Intl.NumberFormat(locale).format(handmadeShare)} %`,
      label: t("heroStatHandmade"),
    },
    { value: "1/1", label: t("heroStatUnique") },
  ];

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

      <div className="shell relative pt-6 lg:pt-8">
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
            <h1 className="mt-3 font-display text-[clamp(2.3rem,min(5.4vw,9svh),4.9rem)] leading-[0.98] font-medium tracking-[-0.03em]">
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
              {t("intro", { count: woods.length })}
            </p>
          </div>
        </div>
      </div>

      {/* The stage */}
      <div className="relative mx-auto mt-2 w-full max-w-[96rem] px-1 sm:mt-4 sm:px-6">
        <div
          className="hero-stage-in relative mx-auto h-[29svh] max-h-[25rem] min-h-[11.5rem] w-full sm:h-[34svh] lg:h-[35svh]"
          style={{ "--i": 4 } as React.CSSProperties}
        >
          {/* Lathe rings behind the pen, very quiet */}
          <svg
            viewBox="0 0 200 200"
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[150%] max-h-none -translate-x-1/2 -translate-y-1/2 text-ring/20 select-none"
          >
            {RINGS.map((r, i) => (
              <circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth={i % 3 === 0 ? 0.35 : 0.2}
                strokeDasharray={i % 4 === 1 ? "0.6 2.4" : undefined}
                opacity={0.5 + ((i * 3) % 5) * 0.1}
              />
            ))}
          </svg>

          <PenStage
            grain={getGrainUrl(wood.image)}
            hardware={hardware}
            spinKey={`${wood.id}:${index}`}
            interactive
            autoRotate
            mode="auto"
            label={t("penLabel", { wood: wood.name })}
            className="h-full w-full"
          />

          {/* Hint chip */}
          <p className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-border/70 bg-cream/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-[0_8px_24px_-16px_rgb(56_36_16/0.5)] backdrop-blur-md sm:inline-flex">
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

          {/* Facts, set like a technical plate in the stage corners */}
          <dl className="pointer-events-none absolute right-5 bottom-4 hidden flex-col items-end gap-0.5 text-right lg:flex">
            {facts.map((f) => (
              <div key={f.label} className="flex items-baseline gap-2">
                <dt className="order-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {f.label}
                </dt>
                <dd className="order-1 font-display text-lg leading-none font-medium text-foreground">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Selected wood + actions */}
      <div className="shell relative">
        <div
          className="hero-rise mt-1 flex flex-col gap-4 border-t border-border/70 pt-4 sm:mt-2 sm:flex-row sm:items-end sm:justify-between sm:gap-8 lg:pt-5"
          style={{ "--i": 5 } as React.CSSProperties}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-ring uppercase">
              {String(index + 1).padStart(2, "0")}
              <span className="text-muted-foreground/70">
                {" "}
                / {String(woods.length).padStart(2, "0")}
              </span>
            </p>
            <div key={wood.id} className="wood-swap mt-1">
              <p className="font-display text-[clamp(1.4rem,2.2vw,2rem)] leading-tight font-medium tracking-[-0.02em]">
                {wood.name}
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
                  {format(wood.price)}
                </span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 xs:flex-row xs:items-center sm:flex-row">
            <Button
              size="lg"
              variant="cedar"
              className="h-12 px-6 text-[0.95rem]"
              asChild
            >
              <Link href={`/custom-order?wood=${wood.id}&model=${hardware.id}`}>
                {t("makePen")}
              </Link>
            </Button>
            <Link
              href="/products"
              className="link-grow inline-flex h-11 items-center justify-center gap-1.5 px-2 text-sm font-semibold text-foreground/80 hover:text-foreground"
            >
              {t("heroCtaSecondary")}
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Wood display */}
      <div
        className="hero-rise relative mt-4 pb-4 lg:mt-5 lg:pb-5"
        style={{ "--i": 6 } as React.CSSProperties}
      >
        <WoodRack woods={woods} index={index} onChange={setIndex} />
      </div>
    </section>
  );
}
