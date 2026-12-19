"use client";

import type { Hardware } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { LuCheck } from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import PenStage from "@/components/three/PenStage";
import { catalogName } from "@/lib/catalog-names";
import { cn } from "@/lib/utils";
import type { HardwareModel } from "./catalog";
import FinishPicker from "./finish-picker";

// Every model is shown in the wood that is on the bench
export default function ModelPicker(props: {
  models: HardwareModel[];
  grain: string;
  selected: Hardware;
  onSelect: (hardware: Hardware) => void;
}) {
  const { models, grain, selected, onSelect } = props;
  const t = useTranslations("customOrder");
  const locale = useLocale();
  const { format } = useLocalPrice();

  return (
    <>
      <h2 className="sr-only">{t("modelStep")}</h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {models.map(({ name, finishes }, index) => {
          const isSelected = name === selected.name;
          // Keep the current finish when the model comes in it
          const shown = isSelected
            ? selected
            : (finishes.find(({ color }) => color === selected.color) ??
              finishes[0]);
          return (
            <li
              key={name}
              className="animate-fade-up"
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
            >
              <div
                className={cn(
                  "flex h-full flex-col rounded-[1.6rem] border bg-cream p-2.5 transition-[transform, box-shadow, border-color] duration-300 ease-out",
                  isSelected
                    ? "border-ring/50 shadow-[0_30px_50px_-34px_rgb(168_69_10/0.5)] ring-2 ring-ring"
                    : "border-border/70 hover:-translate-y-1 hover:border-border hover:shadow-[0_26px_46px_-34px_rgb(56_36_16/0.45)]",
                )}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(shown)}
                  className="w-full rounded-[1.25rem] text-left"
                >
                  <span className="relative block overflow-hidden rounded-[1.2rem] border border-border/60 bg-[radial-gradient(85%_95%_at_50%_42%,#fffdf7_0%,rgba(251,246,236,0.82)_48%,rgba(233,220,201,0.9)_100%)]">
                    {/* A thin inlay of the wood currently on the bench */}
                    <span
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-1.5 bg-cover bg-center"
                      style={{ backgroundImage: `url(${grain})` }}
                    />
                    <PenStage
                      grain={grain}
                      hardware={shown}
                      interactive={false}
                      autoRotate={false}
                      mode="svg"
                      className="aspect-[16/6] w-full"
                    />
                    {isSelected && (
                      <span className="absolute top-3 right-3 flex size-6 animate-pop items-center justify-center rounded-full bg-ring text-white shadow-[0_8px_16px_-8px_rgb(168_69_10/0.95)]">
                        <LuCheck aria-hidden className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className="flex items-start justify-between gap-3 px-1.5 pt-3.5 pb-1">
                    <span className="font-display text-lg leading-tight font-medium tracking-[-0.01em] lg:text-xl">
                      {catalogName(name, locale)}
                    </span>
                    <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-sm leading-none font-semibold text-secondary-foreground tabular-nums">
                      {format(shown.price)}
                    </span>
                  </span>
                </button>
                <div className="mt-2 flex items-center gap-1.5 border-t border-border/60 px-1.5 pt-2">
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {t("finish")}
                  </span>
                  <FinishPicker
                    finishes={finishes}
                    selectedId={isSelected ? selected.id : ""}
                    onSelect={onSelect}
                    showName={isSelected}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
