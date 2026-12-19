import { useId } from "react";
import { cn } from "@/lib/utils";
import { type Cutout, findCutout } from "./cutouts";

// Every pen is drawn in a frame of the same shape, so that nothing moves when the
// model changes. Taller ones, like the razors, are scaled down to fit.
const WIDTH = 1400;
const HEIGHT = 240;
const MAX_HEIGHT = 212;

// The tile goes around the pen once, and repeats from top to bottom (lib/grain.ts)
const GRAIN_HEIGHT = 380;
const GRAIN_LENGTH = (GRAIN_HEIGHT * 960) / 288;

// The tile stacked twice, so that it can scroll around the barrel once
function Grain(props: {
  href: string;
  center: number;
  barrel: Cutout["wood"][number];
}) {
  const { href, center, barrel } = props;
  // A quarter of the tile is the middle of one face of the blank
  const top = barrel.y + barrel.height / 2 - GRAIN_HEIGHT / 4;
  return [0, 1].map((row) => (
    <image
      key={row}
      href={href}
      x={center - GRAIN_LENGTH / 2}
      y={top + row * GRAIN_HEIGHT}
      width={GRAIN_LENGTH}
      height={GRAIN_HEIGHT + 0.5}
      preserveAspectRatio="none"
    />
  ));
}

// The photo of the hardware, with the chosen wood in place of the original one
export default function Pen(props: {
  // Tile of wood grain, see getGrainUrl
  grain: string;
  hardware: { name: string; color: string; image: string };
  // Describes the pen. Leave it out when the text next to it already does.
  label?: string;
  className?: string;
}) {
  const { grain, hardware, label, className } = props;
  const id = useId();
  const cutout = findCutout(hardware);
  const scale = cutout ? Math.min(1, MAX_HEIGHT / cutout.height) : 1;
  const width = cutout ? cutout.width * scale : 0;
  const height = cutout ? cutout.height * scale : 0;
  const top = (HEIGHT - 20 - height) / 2;

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: labelled, or hidden when there is no label
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn("block h-auto w-full", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {!cutout && (
        <image
          href={hardware.image}
          x={(WIDTH - HEIGHT) / 2}
          width={HEIGHT}
          height={HEIGHT}
        />
      )}
      {cutout && (
        <>
          <defs>
            <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#000" stopOpacity="0.5" />
              <stop offset="0.1" stopColor="#000" stopOpacity="0.12" />
              <stop offset="0.18" stopColor="#fff" stopOpacity="0.12" />
              <stop offset="0.26" stopColor="#fff" stopOpacity="0.42" />
              <stop offset="0.35" stopColor="#fff" stopOpacity="0.1" />
              <stop offset="0.5" stopColor="#000" stopOpacity="0" />
              <stop offset="0.86" stopColor="#000" stopOpacity="0.42" />
              <stop offset="1" stopColor="#000" stopOpacity="0.56" />
            </linearGradient>
            <radialGradient id={`${id}-shadow`}>
              <stop offset="0" stopColor="#0b1418" stopOpacity="0.34" />
              <stop offset="0.5" stopColor="#0b1418" stopOpacity="0.15" />
              <stop offset="0.8" stopColor="#0b1418" stopOpacity="0.03" />
              <stop offset="1" stopColor="#0b1418" stopOpacity="0" />
            </radialGradient>
            {cutout.wood.map(({ outline }, i) => (
              <clipPath key={outline} id={`${id}-wood-${i}`}>
                <path d={outline} />
              </clipPath>
            ))}
          </defs>

          <ellipse
            cx={WIDTH / 2}
            cy={Math.min(top + height + 16, HEIGHT - 16)}
            rx={width / 2}
            ry={16}
            fill={`url(#${id}-shadow)`}
          />
          <g transform={`translate(${(WIDTH - width) / 2} ${top}) scale(${scale})`}>
            {cutout.wood.map((barrel, i) => (
              <g key={barrel.outline} clipPath={`url(#${id}-wood-${i})`}>
                {/* A new key replays the spin when the wood changes */}
                <g key={grain} className="pen-grain">
                  <Grain href={grain} center={cutout.width / 2} barrel={barrel} />
                </g>
              </g>
            ))}
            {cutout.wood.map(({ outline }) => (
              <path key={outline} d={outline} fill={`url(#${id}-shade)`} />
            ))}
            <image href={cutout.src} width={cutout.width} height={cutout.height} />
          </g>
        </>
      )}
    </svg>
  );
}
