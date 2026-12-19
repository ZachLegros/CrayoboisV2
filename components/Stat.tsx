import { cn } from "@/lib/utils";

export default function Stat(props: {
  name: string;
  value: string;
  className?: string;
}) {
  const { name, value, className } = props;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {name}
      </p>
      <p className="font-display text-2xl leading-none font-medium tracking-[-0.02em] text-foreground tabular-nums lg:text-[2rem]">
        {value}
      </p>
    </div>
  );
}
