import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-hidden="true">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="h-12 w-64 lg:h-16 lg:w-80" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <div className="mt-10 space-y-4">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="panel flex flex-col gap-5 rounded-3xl p-4 sm:p-5 md:flex-row md:items-center md:gap-6"
          >
            <div className="flex gap-2.5">
              <Skeleton className="aspect-[3/2] w-32 rounded-2xl sm:w-36" />
              <Skeleton className="aspect-[3/2] w-32 rounded-2xl sm:w-36" />
            </div>
            <div className="flex-auto space-y-2.5">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
            <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Shown while a single order is fetched from the orders store
export function OrderDetailLoading() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-10 w-44 rounded-full" />
      <div className="mt-6 flex flex-col gap-4">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-12 w-72 max-w-full lg:h-14" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <div className="flex flex-col gap-4">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="panel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5"
            >
              <Skeleton className="aspect-[3/2] w-full rounded-2xl sm:w-40" />
              <div className="flex-auto space-y-2.5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-6 w-24" />
            </div>
          ))}
        </div>
        <div className="panel space-y-5 rounded-3xl p-6 lg:p-7">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-8 w-full" />
          <div className="space-y-2.5 border-t border-border/70 pt-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-4 w-52 max-w-full" />
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
      </div>
    </div>
  );
}
