import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell pt-6 pb-20 lg:pt-10 lg:pb-28">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-14 w-[min(100%,26rem)] rounded-2xl lg:h-20" />
        <Skeleton className="h-5 w-[min(100%,34rem)] rounded-full" />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 lg:mt-10">
        <Skeleton className="h-11 w-56 rounded-full" />
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="ml-auto h-4 w-52 rounded-full" />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-12 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-16">
        {[...Array(6).keys()].map((item) => (
          <div key={item} className="flex flex-col">
            <Skeleton className="aspect-square w-full rounded-[1.75rem]" />
            <div className="mt-5 space-y-2.5">
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/3 rounded-full" />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-10 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
