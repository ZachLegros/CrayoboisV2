"use client";

import { useLocale, useTranslations } from "next-intl";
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
import { catalogName } from "@/lib/catalog-names";
import { cn } from "@/lib/utils";
import type { Wood } from "./hero";

// Without a scroll event for this long, the rack is at rest
const REST = 140;
// How far a released drag coasts, in seconds at its last speed
const COAST = 0.22;

// Every wood side by side as a large sample, with the chosen one in the middle and the
// others fading away. Behaves like a slider: drag, swipe, click, or use the arrow keys.
export default function WoodRack(props: {
  woods: Wood[];
  index: number;
  onChange: (index: number) => void;
}) {
  const { woods, index, onChange } = props;
  const t = useTranslations("home");
  const locale = useLocale();
  const { format } = useLocalPrice();
  const railRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const restTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The rack is moving to a wood that is already chosen
  const centering = useRef(false);
  const drag = useRef<{
    startX: number;
    startScroll: number;
    moved: boolean;
    lastX: number;
    lastTime: number;
    speed: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const last = woods.length - 1;

  const center = useCallback((i: number, smooth: boolean) => {
    const rail = railRef.current;
    const item = itemRefs.current[i];
    if (!rail || !item) return;
    const left = item.offsetLeft + item.offsetWidth / 2 - rail.clientWidth / 2;
    if (Math.abs(left - rail.scrollLeft) < 1) return;
    centering.current = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left, behavior: smooth && !still ? "smooth" : "instant" });
  }, []);

  const choose = (next: number) => {
    const i = Math.min(Math.max(next, 0), last);
    if (i !== index) onChange(i);
    center(i, true);
  };

  // The wood nearest the middle once the rack has scrolled to a position
  const nearest = (scrollLeft: number) => {
    const middle = scrollLeft + (railRef.current?.clientWidth ?? 0) / 2;
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    itemRefs.current.forEach((item, i) => {
      if (!item) return;
      const distance = Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    return best;
  };

  // Keep the chosen wood in the middle, from the first paint and when resized
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(() => center(indexRef.current, false));
    observer.observe(rail);
    return () => {
      observer.disconnect();
      clearTimeout(restTimer.current);
    };
  }, [center]);

  // Chosen from outside of the rack
  const centered = useRef(index);
  useEffect(() => {
    if (centered.current === index) return;
    centered.current = index;
    center(index, true);
  }, [center, index]);

  const onScroll = () => {
    clearTimeout(restTimer.current);
    restTimer.current = setTimeout(() => {
      if (drag.current) return;
      if (centering.current) centering.current = false;
      else if (railRef.current) choose(nearest(railRef.current.scrollLeft));
    }, REST);
  };

  // The visitor takes over from a move in progress
  const takeOver = () => {
    centering.current = false;
  };

  // Touch screens scroll the rack natively
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    takeOver();
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = {
      startX: event.clientX,
      startScroll: event.currentTarget.scrollLeft,
      moved: false,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // Released outside of the rack before the drag started
    if (event.buttons === 0) {
      drag.current = null;
      return;
    }
    const distance = event.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(distance) < 5) return;
      d.moved = true;
      // Only now: a captured pointer would not click the samples
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    const elapsed = Math.max(event.timeStamp - d.lastTime, 1) / 1000;
    d.speed = d.speed * 0.6 + ((event.clientX - d.lastX) / elapsed) * 0.4;
    d.lastX = event.clientX;
    d.lastTime = event.timeStamp;
    event.currentTarget.scrollTo({
      left: d.startScroll - distance,
      behavior: "instant",
    });
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setDragging(false);
    // A pause before letting go cancels the momentum
    const speed = event.timeStamp - d.lastTime > 80 ? 0 : d.speed;
    choose(nearest(event.currentTarget.scrollLeft - speed * COAST));
  };

  const onKeyDown = (event: KeyboardEvent) => {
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
    choose(targets[event.key]);
  };

  return (
    <div className="[--sample:clamp(6.5rem,16svh,10rem)]">
      {/* The mask belongs to the rail and not to its content: it stays still while
          the woods scroll, and needs no color to match the background */}
      <div
        ref={railRef}
        role="slider"
        tabIndex={0}
        aria-label={t("rackLabel")}
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={woods.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${catalogName(woods[index].name, locale)}, ${format(woods[index].price)}`}
        onKeyDown={onKeyDown}
        onScroll={onScroll}
        onWheel={takeOver}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className={cn(
          "group/rack relative overflow-x-auto overscroll-x-contain outline-none select-none [--fade:6%] [mask-image:linear-gradient(to_right,transparent,#000_var(--fade),#000_calc(100%-var(--fade)),transparent)] [scrollbar-width:none] sm:[--fade:8%] [&::-webkit-scrollbar]:hidden",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {/* Narrow on purpose: the photos have little detail, and look blurry when the
            grain is stretched over a wider sample.
            The side padding lets the first and last woods reach the middle */}
        <div className="flex w-max gap-3.5 px-[calc(50vw-2.5rem)] pt-4 pb-6">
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
                title={catalogName(wood.name, locale)}
                aria-label={catalogName(wood.name, locale)}
                aria-current={selected ? "true" : undefined}
                onClick={() => choose(i)}
                className={cn(
                  "group/sample w-20 shrink-0",
                  dragging ? "cursor-grabbing" : "cursor-pointer",
                )}
              >
                <span
                  className={cn(
                    "stave block h-(--sample) w-full rounded-lg transition-[translate,box-shadow] duration-300 ease-out",
                    selected
                      ? "-translate-y-1.5 shadow-[0_16px_22px_-14px_rgb(56_36_16/0.8)] ring-[3px] ring-ring ring-offset-2 ring-offset-background group-focus-visible/rack:ring-[5px]"
                      : "shadow-[0_8px_14px_-10px_rgb(56_36_16/0.6)] group-hover/sample:-translate-y-1",
                  )}
                  style={
                    {
                      "--grain": `url(${getGrainUrl(wood.image, "small")})`,
                    } as CSSProperties
                  }
                >
                  <span className="grain" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
