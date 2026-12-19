import type { Hardware } from "@prisma/client";
import { useTranslations } from "next-intl";
import { finishStops, getFinish } from "@/components/pen/models";
import { cn } from "@/lib/utils";

const getMetal = (color: string) => {
  const stops = finishStops[getFinish(color)];
  return `linear-gradient(160deg, ${stops[1]}, ${stops[2]} 35%, ${stops[3]} 55%, ${stops[4]})`;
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
