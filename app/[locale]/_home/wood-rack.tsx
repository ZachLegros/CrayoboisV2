"use client";

import { useTranslations } from "next-intl";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
} from "react";
import { getGrainUrl } from "@/components/pen/grain";
import { cn } from "@/lib/utils";
import type { Wood } from "./hero";

// Every wood standing side by side. Behaves like a slider: run the mouse or a
// finger across it, or use the arrow keys.
export default function WoodRack(props: {
  woods: Wood[];
  index: number;
  onChange: (index: number) => void;
}) {
  const { woods, index, onChange } = props;
  const t = useTranslations("home");
  const rackRef = useRef<HTMLDivElement>(null);
  const last = woods.length - 1;

  const select = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), last);
    if (clamped !== index) onChange(clamped);
  };

  const handlePointer = (event: PointerEvent) => {
    const staves = rackRef.current?.children;
    if (!staves) return;
    // Staves change width while the pointer moves, so ask where they are now
    const hit = [...staves].findIndex(
      (stave) => event.clientX < stave.getBoundingClientRect().right,
    );
    if (hit !== -1) select(hit);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      PageUp: index + 5,
      PageDown: index - 5,
      Home: 0,
      End: last,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    select(targets[event.key]);
  };

  return (
    <div
      ref={rackRef}
      role="slider"
      tabIndex={0}
      aria-label={t("rackLabel")}
      aria-valuemin={1}
      aria-valuemax={woods.length}
      aria-valuenow={index + 1}
      aria-valuetext={woods[index].name}
      onPointerDown={handlePointer}
      onPointerMove={handlePointer}
      onKeyDown={handleKeyDown}
      className="flex h-[26svh] min-h-36 w-full cursor-ew-resize touch-pan-y select-none items-end gap-px focus-visible:-outline-offset-4 sm:gap-0.5"
    >
      {woods.map((wood, i) => (
        <div
          key={wood.id}
          className={cn(
            "stave min-w-0 rounded-t-[3px] transition-[flex-grow,height] duration-300 ease-out",
            i === index ? "h-full grow-[3.2]" : "h-[84%] grow",
          )}
          style={{ "--grain": `url(${getGrainUrl(wood.image)})` } as CSSProperties}
        >
          <div className="grain" />
        </div>
      ))}
    </div>
  );
}
