import type { Hardware } from "@prisma/client";
import { useTranslations } from "next-intl";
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
  const selected = finishes.find(({ id }) => id === selectedId);

  return (
    <fieldset className="flex items-center gap-2.5">
      <legend className="sr-only">{t("finish")}</legend>
      {finishes.map((hardware) => (
        <button
          key={hardware.id}
          type="button"
          aria-label={hardware.color}
          aria-pressed={hardware.id === selectedId}
          title={hardware.color}
          onClick={() => onSelect(hardware)}
          className={cn(
            "size-7 rounded-full ring-offset-2 ring-offset-background",
            hardware.id === selectedId && "ring-2 ring-ring",
          )}
          style={{ background: getMetal(hardware.color) }}
        />
      ))}
      {showName && selected && (
        <span className="ml-1 text-sm font-medium">{selected.color}</span>
      )}
    </fieldset>
  );
}
