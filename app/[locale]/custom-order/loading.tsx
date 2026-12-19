import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell pt-5 pb-28 lg:pt-7 lg:pb-20">
      {/* Mobile compact preview */}
      <div className="mb-5 space-y-2 lg:hidden">
        <Skeleton className="h-[150px] w-full rounded-[1.5rem]" />
        <Skeleton className="h-14 w-full rounded-full" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12 xl:gap-10">
        {/* Desktop bench */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="panel rounded-[2rem] p-3">
            <Skeleton className="h-[300px] w-full rounded-[1.5rem] short:h-[232px] xl:h-[340px]" />
            <div className="space-y-3 px-2 pt-4 pb-2">
              <Skeleton className="h-3 w-24 rounded-full" />
              <Skeleton className="h-8 w-3/4 rounded-xl" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-2/3 rounded-full" />
              <div className="flex items-end justify-between gap-4 pt-4">
                <Skeleton className="h-11 w-32 rounded-xl" />
                <Skeleton className="h-5 w-40 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-13 w-full rounded-full" />
            </div>
          </div>
        </div>

        {/* Picker */}
        <div className="min-w-0 lg:col-span-7">
          <Skeleton className="mb-4 hidden h-[68px] w-full rounded-full lg:block" />
          <div className="flex gap-2 overflow-hidden">
            {[...Array(5).keys()].map((item) => (
              <Skeleton
                key={item}
                className="h-10 w-24 shrink-0 rounded-full"
                style={{ width: item === 0 ? 76 : 96 + ((item * 23) % 48) }}
              />
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-10 w-36 rounded-full" />
            <Skeleton className="h-10 w-36 rounded-full" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {[...Array(9).keys()].map((item) => (
              <div
                key={item}
                className="rounded-[1.4rem] border border-border/60 bg-card p-2"
              >
                <Skeleton className="h-20 w-full rounded-[1.05rem] sm:h-24" />
                <div className="space-y-2 px-1.5 pt-3 pb-2">
                  <Skeleton className="h-4 w-3/4 rounded-full" />
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-3 w-16 rounded-full" />
                    <Skeleton className="h-3 w-12 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
