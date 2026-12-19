"use client";

import type { Hardware } from "@prisma/client";
import { useLocalPrice } from "@/components/LocalPrice";
import Pen from "@/components/pen/Pen";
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
  const { format } = useLocalPrice();

  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {models.map(({ name, finishes }) => {
        const isSelected = name === selected.name;
        // Keep the current finish when the model comes in it
        const shown = isSelected
          ? selected
          : (finishes.find(({ color }) => color === selected.color) ?? finishes[0]);
        return (
          <li
            key={name}
            className={cn(
              "rounded-2xl bg-card transition-shadow",
              isSelected ? "ring-3 ring-ring" : "hover:ring-2 hover:ring-input",
            )}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(shown)}
              className="w-full rounded-2xl px-5 pt-5 text-left"
            >
              <Pen grain={grain} hardware={shown} />
              <span className="mt-3 flex items-baseline justify-between gap-3">
                <span className="font-semibold">{name}</span>
                <span className="tabular-nums">{format(shown.price)}</span>
              </span>
            </button>
            <div className="px-5 pt-3 pb-5">
              <FinishPicker
                finishes={finishes}
                selectedId={isSelected ? selected.id : ""}
                onSelect={onSelect}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
