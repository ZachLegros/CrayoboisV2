import type { Hardware } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { catalogName } from "@/lib/catalog-names";
import { cn } from "@/lib/utils";

// Colors are free text typed in the admin, so look for keywords. Chrome otherwise.
const metals: [RegExp, string[]][] = [
  [/\bor\b|gold|doré/i, ["#d3a743", "#fff2c0", "#d6a437", "#76500f"]],
  [/bronze|cuivre/i, ["#6f6343", "#bcae84", "#695d3c", "#2a2413"]],
  [/métallique|noir/i, ["#59646a", "#b0bbc0", "#545f65", "#1b2124"]],
];
const chrome = ["#c3ccd0", "#ffffff", "#b9c3c7", "#56636a"];

const getMetal = (color: string) => {
  const stops = metals.find(([name]) => name.test(color))?.[1] ?? chrome;
  return `linear-gradient(160deg, ${stops[0]}, ${stops[1]} 35%, ${stops[2]} 55%, ${stops[3]})`;
};

export default function FinishPicker(props: {
  finishes: Hardware[];
  selectedId: string;
  onSelect: (hardware: Hardware) => void;
  showName?: boolean;
}) {
  const { finishes, selectedId, onSelect, showName } = props;
  const t = useTranslations("customOrder");
  const locale = useLocale();
  const selected = finishes.find(({ id }) => id === selectedId);

  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-0.5">
      <legend className="sr-only">{t("finish")}</legend>
      {finishes.map((hardware) => {
        const isSelected = hardware.id === selectedId;
        return (
          <button
            key={hardware.id}
            type="button"
            aria-label={catalogName(hardware.color, locale)}
            aria-pressed={isSelected}
            title={catalogName(hardware.color, locale)}
            onClick={() => onSelect(hardware)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-110 active:scale-95"
          >
            <span
              aria-hidden
              className={cn(
                "block size-8 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14),0_6px_10px_-6px_rgb(0_0_0/0.5)] ring-offset-2 ring-offset-card transition-[box-shadow,transform] duration-200",
                isSelected && "scale-105 ring-2 ring-ring",
              )}
              style={{ background: getMetal(hardware.color) }}
            />
          </button>
        );
      })}
      {showName && selected && (
        <span className="ml-1.5 text-sm font-medium text-foreground">
          {catalogName(selected.color, locale)}
        </span>
      )}
    </fieldset>
  );
}
