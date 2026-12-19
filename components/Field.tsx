import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// A labelled row in the detail cards: label column, editable value column.
export default function Field(props: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const { label, children, className } = props;
  return (
    <div
      className={cn(
        "grid items-center gap-1.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5",
        className,
      )}
    >
      <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
