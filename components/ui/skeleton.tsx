import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-foreground/[0.07] shimmer",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
