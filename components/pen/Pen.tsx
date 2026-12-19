import { useId } from "react";
import { cn } from "@/lib/utils";
import {
  defaultPenModel,
  type Finish,
  finishStops,
  type PenModel,
  type PenSection,
} from "./models";

type PlacedSection = PenSection & { x: number };

const GRAIN_HEIGHT = 96;
const GRAIN_LENGTH = 520;
const stopOffsets = [0, 0.12, 0.28, 0.44, 0.64, 0.84, 1];

const placeSections = (model: PenModel): PlacedSection[] => {
  let x = model.start ?? 0;
  return model.sections.map((section) => {
    const placed = { ...section, x };
    x += section.length;
    return placed;
  });
};

// Outline of a section seen from the side, mirrored around the axis
function outline({ x, length, radius: [r0, r1], bulge = 0, dome }: PlacedSection) {
  const end = x + length;
  const middle = x + length / 2;
  const swell = (r0 + r1) / 2 + bulge * 2;
  if (dome) {
    const bend = x + length * 0.55;
    return `M${x} ${-r0}C${bend} ${-r0} ${end} ${-r1 * 0.8} ${end} 0C${end} ${
      r1 * 0.8
    } ${bend} ${r0} ${x} ${r0}Z`;
  }
  return `M${x} ${-r0}Q${middle} ${-swell} ${end} ${-r1}L${end} ${r1}Q${middle} ${swell} ${x} ${r0}Z`;
}

// The same strip stacked three times, every other one mirrored, so that it can
// scroll around the barrel without a visible seam
function Grain(props: { href: string; x: number; length: number; flip?: boolean }) {
  const { href, x, length, flip } = props;
  const width = Math.max(length, GRAIN_LENGTH);
  const center = x + length / 2;
  return (
    <g transform={flip ? `translate(${2 * center} 0) scale(-1 1)` : undefined}>
      {[0, 1, 2].map((row) => (
        <image
          key={row}
          href={href}
          x={center - width / 2}
          y={-GRAIN_HEIGHT / 2}
          width={width}
          height={GRAIN_HEIGHT + 0.5}
          preserveAspectRatio="none"
          transform={
            row === 1
              ? `translate(0 ${GRAIN_HEIGHT}) scale(1 -1)`
              : `translate(0 ${row * GRAIN_HEIGHT})`
          }
        />
      ))}
    </g>
  );
}

function Grooves({ section }: { section: PlacedSection }) {
  const { x, length, grooves = 0, radius } = section;
  return Array.from({ length: grooves }, (_, i) => {
    const t = (i + 1) / (grooves + 1);
    const r = radius[0] + (radius[1] - radius[0]) * t;
    return (
      <path
        // biome-ignore lint/suspicious/noArrayIndexKey: the grooves never change
        key={i}
        d={`M${x + length * t} ${-r}V${r}`}
        stroke="#000"
        strokeOpacity={0.4}
        strokeWidth={2.5}
      />
    );
  });
}

function Head({ type, paint }: { type: PenModel["head"]; paint: Paint }) {
  if (type === "nib")
    return (
      <>
        <path
          d="M0 2C30 -8 62 -24 112 -20V20C70 22 30 10 0 2Z"
          fill={paint("gold")}
        />
        <path d="M4 1H76" stroke="#3b2807" strokeWidth={1.6} />
        <circle cx={78} cy={1} r={4} fill="#3b2807" />
      </>
    );
  if (type === "razor")
    return (
      <>
        <path
          d="M60 -20C100 -34 130 -22 160 -12V12C130 22 100 34 60 20Z"
          fill={paint("metal")}
        />
        <rect x={18} y={-72} width={50} height={144} rx={10} fill={paint("black")} />
        <rect x={10} y={-64} width={12} height={128} rx={5} fill="#2d5ba8" />
        {[30, 40, 50].map((x) => (
          <path key={x} d={`M${x} -60V60`} stroke="#c9d2d6" strokeWidth={2.5} />
        ))}
      </>
    );
  if (type === "spoon")
    return (
      <>
        <ellipse cx={122} cy={0} rx={118} ry={62} fill={paint("metal")} />
        <ellipse cx={116} cy={5} rx={98} ry={47} fill="#000" fillOpacity={0.28} />
      </>
    );
  return null;
}

type Paint = (material: Exclude<PenSection["material"], "wood">) => string;

export default function Pen(props: {
  // Strip of wood grain, see getGrainUrl
  grain: string;
  model?: PenModel | null;
  finish?: Finish;
  // Describes the pen. Leave it out when the text next to it already does.
  label?: string;
  // Plays the pen being cut from a square blank, once
  turned?: boolean;
  className?: string;
}) {
  const { grain, finish = "chrome", label, turned, className } = props;
  const model = props.model ?? defaultPenModel;
  const id = useId();
  const sections = placeSections(model);
  const wood = sections.filter((section) => section.material === "wood");
  const blankStart = wood[0].x;
  const lastWood = wood[wood.length - 1];
  const blankEnd = lastWood.x + lastWood.length;

  const paint: Paint = (material) => `url(#${id}-${material})`;
  const gradients = {
    metal: finishStops[finish],
    gold: finishStops.gold,
    black: finishStops.black,
  };

  const renderMetal = (section: PlacedSection) => (
    <g key={section.x}>
      <path d={outline(section)} fill={paint(section.material as "metal")} />
      <Grooves section={section} />
    </g>
  );
  const isMetal = (section: PlacedSection) => section.material !== "wood";
  const front = sections.filter((s) => isMetal(s) && s.x < blankStart);
  const back = sections.filter((s) => isMetal(s) && s.x >= blankStart);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: labelled, or hidden when there is no label
    <svg
      viewBox="-6 -80 1012 176"
      className={cn("pen block h-auto w-full", turned && "pen-turned", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        {Object.entries(gradients).map(([name, stops]) => (
          <linearGradient
            key={name}
            id={`${id}-${name}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            {stops.map((color, i) => (
              <stop key={stopOffsets[i]} offset={stopOffsets[i]} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.6" />
          <stop offset="0.12" stopColor="#000" stopOpacity="0.14" />
          <stop offset="0.2" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.62" />
          <stop offset="0.31" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0.52" />
          <stop offset="0.95" stopColor="#000" stopOpacity="0.4" />
          <stop offset="1" stopColor="#000" stopOpacity="0.62" />
        </linearGradient>
        <radialGradient id={`${id}-shadow`}>
          <stop offset="0" stopColor="#0b1418" stopOpacity="0.36" />
          <stop offset="0.5" stopColor="#0b1418" stopOpacity="0.16" />
          <stop offset="0.8" stopColor="#0b1418" stopOpacity="0.03" />
          <stop offset="1" stopColor="#0b1418" stopOpacity="0" />
        </radialGradient>
        {wood.map((section, i) => (
          <clipPath key={section.x} id={`${id}-wood-${i}`}>
            <path d={outline(section)} />
          </clipPath>
        ))}
        {turned && (
          <>
            <clipPath id={`${id}-cut`}>
              <rect className="pen-cut" x={0} y={-90} width={1000} height={180} />
            </clipPath>
            <clipPath id={`${id}-uncut`}>
              <rect className="pen-uncut" x={0} y={-90} width={1000} height={180} />
            </clipPath>
            <clipPath id={`${id}-blank`}>
              <rect
                x={blankStart}
                y={-56}
                width={blankEnd - blankStart}
                height={112}
              />
            </clipPath>
          </>
        )}
      </defs>

      <ellipse cx={500} cy={72} rx={500} ry={20} fill={`url(#${id}-shadow)`} />

      {turned && (
        <g className="pen-blank" clipPath={`url(#${id}-uncut)`}>
          <g clipPath={`url(#${id}-blank)`}>
            <g className="pen-grain">
              <Grain href={grain} x={blankStart} length={blankEnd - blankStart} />
            </g>
            <rect
              x={0}
              y={4}
              width={1000}
              height={60}
              fill="#000"
              fillOpacity={0.28}
            />
          </g>
        </g>
      )}

      <g clipPath={turned ? `url(#${id}-cut)` : undefined}>
        {wood.map((section, i) => (
          <g key={section.x} clipPath={`url(#${id}-wood-${i})`}>
            {/* A new key replays the spin when the wood changes */}
            <g key={grain} className="pen-grain">
              <Grain
                href={grain}
                x={section.x}
                length={section.length}
                flip={i % 2 === 1}
              />
            </g>
          </g>
        ))}
        {wood.map((section) => (
          <path key={section.x} d={outline(section)} fill={`url(#${id}-shade)`} />
        ))}
      </g>

      <g className="pen-front">
        <Head type={model.head} paint={paint} />
        {front.map(renderMetal)}
      </g>
      <g className="pen-back">
        {back.map(renderMetal)}
        {model.buttons && (
          <rect
            x={model.buttons}
            y={4}
            width={70}
            height={9}
            rx={4}
            fill="#15191b"
          />
        )}
        {model.bolt && (
          <>
            <path
              d={`M${model.bolt} 8H${model.bolt + 90}`}
              stroke="#15191b"
              strokeWidth={9}
            />
            <path
              d={`M${model.bolt + 24} 8V48`}
              stroke={paint("metal")}
              strokeWidth={12}
            />
            <rect
              x={model.bolt + 18}
              y={8}
              width={12}
              height={42}
              fill={paint("metal")}
            />
            <circle cx={model.bolt + 24} cy={54} r={13} fill={paint("metal")} />
          </>
        )}
        {model.clip && <Clip {...model.clip} paint={paint} />}
      </g>
    </svg>
  );
}

function Clip(props: NonNullable<PenModel["clip"]> & { paint: Paint }) {
  const { from, to, y, wide, paint } = props;
  const h = wide ? 9 : 6;
  return (
    <>
      <path
        d={`M${from + 6} ${y + h + 7}L${to} ${y + h + 4}`}
        stroke="#000"
        strokeOpacity={0.35}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d={`M${to} ${y - h}L${from + 16} ${y - h * 0.6}Q${from} ${y - h * 0.4} ${from} ${y + 2}Q${from + 2} ${
          y + h + 2
        } ${from + 18} ${y + h * 0.7}L${to} ${y + h}Z`}
        fill={paint("metal")}
      />
    </>
  );
}
