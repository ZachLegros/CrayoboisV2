import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell py-10 lg:py-16">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="h-12 w-56 lg:h-16 lg:w-72" />
        <Skeleton className="h-8 w-32 rounded-full" />
      </div>
      <div className="mt-8 grid items-start gap-8 lg:mt-12 lg:grid-cols-[1fr_25rem] lg:gap-12">
        <div className="flex flex-col gap-4">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:gap-5 sm:p-5"
            >
              <Skeleton className="aspect-[3/2] w-36 self-start rounded-2xl xs:w-44 sm:w-44" />
              <div className="flex flex-auto flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2.5">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-11 w-32 rounded-full" />
                  <Skeleton className="h-9 w-24 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="panel space-y-6 rounded-3xl p-6 lg:p-7">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-auto space-y-2.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-14 rounded-2xl" />
          </div>
          <div className="space-y-3 border-t border-border/70 pt-5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-3 h-8 w-full" />
          </div>
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
