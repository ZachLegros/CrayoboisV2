"use client";

import { useTranslations } from "next-intl";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import { cn } from "@/lib/utils";
import type { Wood } from "./hero";

const clampIndex = (v: number, last: number) => Math.min(Math.max(v, 0), last);

// Every wood standing side by side in a display rack. Behaves like a slider:
// drag with the mouse (with inertia), swipe natively on touch, click a blank,
// or use the arrow keys, Home/End and PageUp/PageDown.
export default function WoodRack(props: {
  woods: Wood[];
  index: number;
  onChange: (index: number) => void;
}) {
  const { woods, index, onChange } = props;
  const t = useTranslations("home");
  const { format } = useLocalPrice();
  const sliderRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const last = woods.length - 1;

  const indexRef = useRef(index);
  indexRef.current = index;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [dragging, setDragging] = useState(false);
  const programmatic = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    moved: boolean;
    vel: number;
    lastX: number;
    lastT: number;
    edgeDir: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    moved: false,
    vel: 0,
    lastX: 0,
    lastT: 0,
    edgeDir: 0,
  });
  const raf = useRef(0);

  const select = useCallback(
    (next: number) => {
      const clamped = clampIndex(next, last);
      if (clamped !== indexRef.current) {
        indexRef.current = clamped;
        onChangeRef.current(clamped);
      }
    },
    [last],
  );

  const centerOf = useCallback((i: number) => {
    const el = itemRefs.current[i];
    return el ? el.offsetLeft + el.offsetWidth / 2 : 0;
  }, []);

  // Scroll the rail so the chosen blank sits in the middle of the viewport
  const scrollToIndex = useCallback(
    (i: number, smooth: boolean) => {
      const slider = sliderRef.current;
      if (!slider) return;
      const target = Math.round(centerOf(i) - slider.clientWidth / 2);
      const max = slider.scrollWidth - slider.clientWidth;
      const left = Math.min(Math.max(target, 0), Math.max(0, max));
      if (programmatic.current !== undefined) clearTimeout(programmatic.current);
      programmatic.current = setTimeout(
        () => {
          programmatic.current = undefined;
        },
        smooth ? 620 : 450,
      );
      if (smooth) slider.scrollTo({ left, behavior: "smooth" });
      else slider.scrollLeft = left;
    },
    [centerOf],
  );

  // Native touch / wheel scrolling: once the rail comes to rest, pick whichever
  // blank sits nearest the middle. Debounced so momentum never feeds back into
  // the auto-centering below.
  const scrollSettle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onScroll = useCallback(() => {
    if (programmatic.current !== undefined || drag.current.active) return;
    if (scrollSettle.current !== undefined) clearTimeout(scrollSettle.current);
    scrollSettle.current = setTimeout(() => {
      scrollSettle.current = undefined;
      const slider = sliderRef.current;
      if (!slider || drag.current.active) return;
      const mid = slider.scrollLeft + slider.clientWidth / 2;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i <= last; i++) {
        const d = Math.abs(centerOf(i) - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      select(best);
    }, 140);
  }, [centerOf, last, select]);

  // Keyboard selection also keeps the blank centered
  const selectAndCenter = useCallback(
    (next: number) => {
      const clamped = clampIndex(next, last);
      select(clamped);
      scrollToIndex(clamped, true);
    },
    [last, scrollToIndex, select],
  );

  // Start with the chosen blank in the middle of the rail
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      scrollToIndex(indexRef.current, false);
    });
    return () => cancelAnimationFrame(id);
  }, [scrollToIndex]);

  // When the index changes from the outside (buttons, parent), recenter it
  const prevIndex = useRef(index);
  useEffect(() => {
    if (prevIndex.current === index) return;
    prevIndex.current = index;
    if (drag.current.active) return;
    scrollToIndex(index, true);
  }, [index, scrollToIndex]);

  // Chip nearest to a client X position while dragging with the mouse
  const indexAtClientX = useCallback(
    (clientX: number) => {
      const slider = sliderRef.current;
      if (!slider) return indexRef.current;
      const x = clientX - slider.getBoundingClientRect().left + slider.scrollLeft;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i <= last; i++) {
        const d = Math.abs(centerOf(i) - x);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    },
    [centerOf, last],
  );

  // Auto-scroll while the pointer rests near an edge, then coast after release
  const runLoop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    let prev = performance.now();
    const step = (now: number) => {
      const slider = sliderRef.current;
      if (!slider) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const d = drag.current;
      if (d.active) {
        // Mouse drag: keep dragging the pointer position across the rail
        if (d.edgeDir !== 0) {
          slider.scrollLeft += d.edgeDir * 720 * dt;
        }
        d.vel *= Math.exp(-dt * 6);
        raf.current = requestAnimationFrame(step);
        return;
      }
      // Released: coast from where the pointer left off
      if (Math.abs(d.vel) < 8) return;
      slider.scrollLeft += d.vel * dt;
      d.vel *= Math.exp(-dt * 3.6);
      const atStart = slider.scrollLeft <= 0;
      const atEnd = slider.scrollLeft >= slider.scrollWidth - slider.clientWidth - 1;
      if ((atStart && d.vel < 0) || (atEnd && d.vel > 0)) return;
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      if (programmatic.current !== undefined) clearTimeout(programmatic.current);
      if (scrollSettle.current !== undefined) clearTimeout(scrollSettle.current);
    },
    [],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const d = drag.current;
    d.active = true;
    d.pointerId = event.pointerId;
    d.startX = event.clientX;
    d.moved = false;
    d.vel = 0;
    d.lastX = event.clientX;
    d.lastT = performance.now();
    d.edgeDir = 0;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    setDragging(true);
    runLoop();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.active || event.pointerId !== d.pointerId) return;
    const slider = sliderRef.current;
    if (!slider) return;
    const dx = event.clientX - d.lastX;
    if (Math.abs(event.clientX - d.startX) > 4) d.moved = true;
    const now = performance.now();
    const dt = Math.max(0.004, (now - d.lastT) / 1000);
    d.vel = d.vel * 0.65 + (dx / dt) * 0.35;
    d.lastX = event.clientX;
    d.lastT = now;
    const rect = slider.getBoundingClientRect();
    const edge = 56;
    d.edgeDir =
      event.clientX < rect.left + edge
        ? -1
        : event.clientX > rect.right - edge
          ? 1
          : 0;
    if (d.moved) select(indexAtClientX(event.clientX));
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.active || event.pointerId !== d.pointerId) return;
    d.active = false;
    d.pointerId = null;
    d.edgeDir = 0;
    setDragging(false);
    // Coast and center on the resting blank
    if (Math.abs(d.vel) > 60) {
      runLoop();
      const stop = () => {
        const slider = sliderRef.current;
        if (slider && !d.active) {
          const mid = slider.scrollLeft + slider.clientWidth / 2;
          let best = indexRef.current;
          let bestDist = Number.POSITIVE_INFINITY;
          for (let i = 0; i <= last; i++) {
            const dist = Math.abs(centerOf(i) - mid);
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          }
          select(best);
          scrollToIndex(best, true);
        }
      };
      const check = () => {
        if (d.active) return;
        if (Math.abs(d.vel) < 12) {
          stop();
          return;
        }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    } else {
      const at = indexAtClientX(event.clientX);
      select(at);
      scrollToIndex(at, true);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowRight: indexRef.current + 1,
      ArrowUp: indexRef.current + 1,
      ArrowLeft: indexRef.current - 1,
      ArrowDown: indexRef.current - 1,
      PageUp: indexRef.current + 5,
      PageDown: indexRef.current - 5,
      Home: 0,
      End: last,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    selectAndCenter(targets[event.key]);
  };

  return (
    <div className="relative">
      <div className="shell flex items-center justify-between pb-2 text-xs text-muted-foreground">
        <span className="font-semibold tracking-[0.12em] text-foreground/70 uppercase">
          {t("rackLabel")}
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M8 7l-5 5 5 5" />
            <path d="M16 7l5 5-5 5" />
          </svg>
          {t("rackHint")}
        </span>
      </div>

      <div
        ref={sliderRef}
        role="slider"
        tabIndex={0}
        aria-label={t("rackLabel")}
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={woods.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${woods[index].name}, ${format(woods[index].price)}`}
        onKeyDown={handleKeyDown}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={cn(
          "group/rack relative touch-pan-x overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-offset-[-2px] [&::-webkit-scrollbar]:hidden",
          dragging ? "cursor-grabbing select-none" : "cursor-grab",
        )}
      >
        {/* fade edges so blanks slide in and out of the light */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-16 bg-gradient-to-r from-background to-transparent lg:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-16 bg-gradient-to-l from-background to-transparent lg:block"
        />

        <div className="flex snap-x snap-proximity items-end gap-2.5 px-5 pt-10 pb-5 lg:gap-3.5 lg:px-10">
          {woods.map((wood, i) => {
            const selected = i === index;
            return (
              <button
                key={wood.id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                tabIndex={-1}
                aria-label={`${wood.name} — ${format(wood.price)}`}
                aria-current={selected ? "true" : undefined}
                onClick={() => {
                  if (drag.current.moved) return;
                  selectAndCenter(i);
                }}
                className={cn(
                  "relative shrink-0 snap-center rounded-[14px] transition-[transform,height,width] duration-300 ease-out focus-visible:outline-offset-4",
                  "w-14 xs:w-16 lg:w-[4.25rem]",
                  selected
                    ? "-translate-y-0.5 h-[7.5rem] lg:h-[7.75rem]"
                    : "h-[5rem] lg:h-[5.25rem]",
                )}
              >
                {/* Name + price tag above the raised blank */}
                <span
                  className={cn(
                    "pointer-events-none absolute -top-10 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-ring/30 bg-cream px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-foreground shadow-[0_10px_22px_-14px_rgb(56_36_16/0.6)] transition-all duration-300",
                    selected
                      ? "translate-y-0 opacity-100"
                      : "pointer-events-none translate-y-1.5 opacity-0 group-hover/rack:opacity-0",
                  )}
                >
                  <span className="max-w-36 truncate">{wood.name}</span>
                  <span className="text-ring tabular-nums">
                    {format(wood.price)}
                  </span>
                </span>
                {/* Little stem linking the tag to the selected blank */}
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -top-1.5 left-1/2 size-2 -translate-x-1/2 rotate-45 border-r border-b border-ring/30 bg-cream transition-opacity duration-300",
                    selected ? "opacity-100" : "opacity-0",
                  )}
                />

                <span
                  className={cn(
                    "stave block h-full w-full rounded-[14px] transition-[box-shadow,transform] duration-300",
                    selected
                      ? "shadow-[0_18px_30px_-16px_rgb(56_36_16/0.75)] ring-2 ring-ring ring-offset-2 ring-offset-background"
                      : "shadow-[0_10px_18px_-14px_rgb(56_36_16/0.6)] ring-1 ring-black/10 ring-inset hover:-translate-y-0.5",
                  )}
                  style={
                    {
                      "--grain": `url(${getGrainUrl(wood.image, "small")})`,
                    } as CSSProperties
                  }
                >
                  <span className="grain" />
                </span>
                {/* Soft top light on every blank */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[14px] bg-gradient-to-b from-white/25 via-transparent to-black/25 mix-blend-soft-light"
                />
                {/* Wide invisible hit area so blanks are easy to grab */}
                <span aria-hidden className="absolute inset-x-[-5px] inset-y-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
