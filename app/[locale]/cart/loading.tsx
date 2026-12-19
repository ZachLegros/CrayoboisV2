import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell py-8 lg:py-12">
      <Skeleton className="h-11 w-48 lg:h-16" />
      <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div className="space-y-5">
          <Skeleton className="h-32 rounded-sm" />
          <Skeleton className="h-32 rounded-sm" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}
