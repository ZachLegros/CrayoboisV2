import { cn } from "@/lib/utils";

// Decorative turning rings: concentric arcs that echo the lathe and wood grain
export function LatheRings(props: { className?: string; count?: number }) {
  const { className, count = 17 } = props;
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {Array.from({ length: count }).map((_, i) => {
        const r = 10 + i * 5.4;
        return (
          <circle
            // biome-ignore lint/suspicious/noArrayIndexKey: static decorative list
            key={i}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={i % 3 === 0 ? 1.4 : 0.7}
            strokeDasharray={i % 4 === 1 ? "1 3" : undefined}
            opacity={0.3 + ((i * 7) % 10) * 0.06}
          />
        );
      })}
    </svg>
  );
}
