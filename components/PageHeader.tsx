import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Section header used across the content pages: short label, serif title, intro.
export function PageHeader(props: {
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  const { title, intro, children, className, align = "left" } = props;
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" && "items-center text-center",
        className,
      )}
    >
      <h1 className="max-w-4xl font-display text-[clamp(2.3rem,4.6vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.025em]">
        {title}
      </h1>
      {intro && (
        <p
          className={cn(
            "max-w-2xl text-lg leading-relaxed text-muted-foreground lg:text-xl",
            align === "center" && "mx-auto",
          )}
        >
          {intro}
        </p>
      )}
      {children}
    </div>
  );
}
