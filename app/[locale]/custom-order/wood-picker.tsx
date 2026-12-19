"use client";

import type { Material } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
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
import { cn } from "@/lib/utils";
import { filterMaterials, getOptions, noFilters, type SortOrder } from "./catalog";

const ALL = "all";

export default function WoodPicker(props: {
  materials: Material[];
  selectedId: string;
  onSelect: (material: Material) => void;
}) {
  const { materials, selectedId, onSelect } = props;
  const t = useTranslations("customOrder");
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <fieldset className="-mx-5 flex min-w-0 max-w-[100vw] gap-1.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:max-w-full lg:flex-wrap lg:px-0">
          <legend className="sr-only">{tFilters("type")}</legend>
          {[null, ...types].map((type) => (
            <Button
              key={type}
              size="sm"
              variant={filters.type === type ? "default" : "secondary"}
              aria-pressed={filters.type === type}
              onClick={() => setFilters({ ...filters, type })}
            >
              {type ?? tFilters("allTypes")}
            </Button>
          ))}
        </fieldset>
        <div className="flex gap-2 lg:ml-auto">
          <Select
            value={filters.origin ?? ALL}
            onValueChange={(value) =>
              setFilters({ ...filters, origin: value === ALL ? null : value })
            }
          >
            <SelectTrigger className="w-auto gap-2" aria-label={tFilters("origin")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tFilters("allOrigins")}</SelectItem>
              {origins.map((origin) => (
                <SelectItem key={origin} value={origin}>
                  {origin}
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
            <SelectTrigger className="w-auto gap-2" aria-label={tFilters("sort")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="color">{tFilters("byColor")}</SelectItem>
              <SelectItem value="asc">{tFilters("priceAscending")}</SelectItem>
              <SelectItem value="desc">{tFilters("priceDescending")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {woods.length === 0 && (
        <div className="py-16">
          <p className="font-display text-2xl font-medium">{t("noFilterResult")}</p>
          <Button className="mt-5" onClick={() => setFilters(noFilters)}>
            {t("resetFilters")}
          </Button>
        </div>
      )}

      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {woods.map((wood) => (
          <li key={wood.id}>
            <button
              type="button"
              aria-pressed={wood.id === selectedId}
              onClick={() => onSelect(wood)}
              className="group w-full rounded-[3px] text-left"
            >
              {/* biome-ignore lint/performance/noImgElement: already small, and cached forever */}
              <img
                src={getGrainUrl(wood.image)}
                alt=""
                loading="lazy"
                className={cn(
                  "h-16 w-full rounded-[3px] bg-muted object-cover ring-offset-3 ring-offset-background transition-shadow lg:h-20",
                  wood.id === selectedId
                    ? "ring-3 ring-ring"
                    : "group-hover:ring-2 group-hover:ring-input",
                )}
              />
              <span className="mt-3 flex items-baseline justify-between gap-3 leading-snug">
                <span className="font-semibold">{wood.name}</span>
                <span className="shrink-0 tabular-nums">{format(wood.price)}</span>
              </span>
              {wood.origin !== "Inconnu" && (
                <span className="block text-sm text-muted-foreground">
                  {wood.origin}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
