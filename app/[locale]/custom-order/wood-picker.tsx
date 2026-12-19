"use client";

import type { Material } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { type CSSProperties, useMemo, useState } from "react";
import {
  LuArrowUpDown,
  LuCheck,
  LuMapPin,
  LuRotateCcw,
  LuSearchX,
} from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { catalogName } from "@/lib/catalog-names";
import { cn } from "@/lib/utils";
import { filterMaterials, getOptions, noFilters, type SortOrder } from "./catalog";

const ALL = "all";

const triggerClass =
  "h-10 w-auto gap-2 rounded-full border-border/70 bg-card/80 pr-3 pl-3.5 text-sm font-medium shadow-[0_10px_22px_-20px_rgb(56_36_16/0.6)] hover:border-foreground/40 data-[state=open]:border-ring";

export default function WoodPicker(props: {
  materials: Material[];
  selectedId: string;
  onSelect: (material: Material) => void;
}) {
  const { materials, selectedId, onSelect } = props;
  const t = useTranslations("customOrder");
  const locale = useLocale();
  const tFilters = useTranslations("filters");
  const { format } = useLocalPrice();
  const [filters, setFilters] = useState(noFilters);

  const types = useMemo(() => getOptions(materials, "type"), [materials]);
  const origins = useMemo(() => getOptions(materials, "origin"), [materials]);
  const woods = useMemo(
    () => filterMaterials(materials, filters),
    [materials, filters],
  );

  return (
    <>
      <h2 className="sr-only">{t("woodStep")}</h2>
      <div className="flex flex-col gap-3">
        <fieldset className="-mx-5 flex min-w-0 gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          <legend className="sr-only">{tFilters("type")}</legend>
          {[null, ...types].map((type) => {
            const active = filters.type === type;
            return (
              <button
                key={type ?? ALL}
                type="button"
                aria-pressed={active}
                onClick={() => setFilters({ ...filters, type })}
                className={cn(
                  "h-10 shrink-0 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-200",
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_10px_20px_-14px_rgb(42_32_25/0.9)]"
                    : "border border-border/70 bg-card/70 text-foreground/75 hover:border-foreground/30 hover:bg-card hover:text-foreground",
                )}
              >
                {type ? catalogName(type, locale) : tFilters("allTypes")}
              </button>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={filters.origin ?? ALL}
            onValueChange={(value) =>
              setFilters({ ...filters, origin: value === ALL ? null : value })
            }
          >
            <SelectTrigger className={triggerClass} aria-label={tFilters("origin")}>
              <LuMapPin aria-hidden className="size-4 shrink-0 text-ring" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tFilters("allOrigins")}</SelectItem>
              {origins.map((origin) => (
                <SelectItem key={origin} value={origin}>
                  {catalogName(origin, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.sort}
            onValueChange={(sort) =>
              setFilters({ ...filters, sort: sort as SortOrder })
            }
          >
            <SelectTrigger className={triggerClass} aria-label={tFilters("sort")}>
              <LuArrowUpDown aria-hidden className="size-4 shrink-0 text-ring" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="color">{tFilters("byColor")}</SelectItem>
              <SelectItem value="asc">{tFilters("priceAscending")}</SelectItem>
              <SelectItem value="desc">{tFilters("priceDescending")}</SelectItem>
            </SelectContent>
          </Select>
          <p
            aria-live="polite"
            className="ml-auto text-sm font-medium text-muted-foreground tabular-nums"
          >
            {t("resultCount", { count: woods.length })}
          </p>
        </div>
      </div>

      {woods.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-[1.75rem] border border-dashed border-input/70 bg-card/60 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-ring">
            <LuSearchX aria-hidden className="size-5" />
          </span>
          <p className="mt-4 font-display text-2xl font-medium leading-tight">
            {t("noFilterResult")}
          </p>
          <Button className="mt-5" onClick={() => setFilters(noFilters)}>
            <LuRotateCcw aria-hidden className="mr-2 size-4" />
            {t("resetFilters")}
          </Button>
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
          {woods.map((wood, index) => {
            const selected = wood.id === selectedId;
            return (
              <li
                key={wood.id}
                className="animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 11) * 35}ms` }}
              >
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(wood)}
                  className={cn(
                    "group flex h-full w-full flex-col rounded-[1.4rem] border bg-card p-2 text-left transition-[transform, box-shadow, border-color] duration-300 ease-out hover:-translate-y-1",
                    selected
                      ? "-translate-y-0.5 border-ring/50 shadow-[0_28px_46px_-32px_rgb(168_69_10/0.55)] ring-2 ring-ring ring-offset-2 ring-offset-background"
                      : "border-border/70 hover:border-border hover:shadow-[0_26px_44px_-32px_rgb(56_36_16/0.48)]",
                  )}
                >
                  <span className="relative block overflow-hidden rounded-[1.05rem] bg-muted">
                    <span
                      aria-hidden
                      className="stave block h-24 w-full transition-transform duration-700 ease-out group-hover:scale-[1.06] sm:h-32 lg:h-36"
                      style={
                        {
                          "--grain": `url(${getGrainUrl(wood.image, "small")})`,
                        } as CSSProperties
                      }
                    >
                      <span className="grain" />
                    </span>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.36)_0%,rgba(255,255,255,0.06)_22%,rgba(255,255,255,0)_40%,rgba(0,0,0,0.2)_100%)]"
                    />
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-[1.05rem] ring-1 ring-black/5 ring-inset"
                    />
                    {selected && (
                      <span className="absolute top-2 left-2 inline-flex animate-pop items-center gap-1 rounded-full bg-ring px-2.5 py-1 text-[11px] leading-none font-bold text-white shadow-[0_8px_16px_-8px_rgb(168_69_10/0.95)]">
                        <LuCheck aria-hidden className="size-3" strokeWidth={3} />
                        {t("onBench")}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col px-1.5 pt-2.5 pb-1.5">
                    <span className="text-[0.9375rem] leading-snug font-semibold text-foreground">
                      {catalogName(wood.name, locale)}
                    </span>
                    <span className="mt-auto flex items-baseline justify-between gap-2 pt-1.5">
                      <span className="truncate text-[0.8125rem] text-muted-foreground">
                        {wood.origin !== "Inconnu"
                          ? catalogName(wood.origin, locale)
                          : null}
                      </span>
                      <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums">
                        {format(wood.price)}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
