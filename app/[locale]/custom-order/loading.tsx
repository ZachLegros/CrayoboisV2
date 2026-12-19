import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell py-6">
      <Skeleton className="h-64 w-full rounded-2xl lg:h-80" />
      <div className="mt-24 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {[...Array(12).keys()].map((item) => (
          <Skeleton className="h-16 rounded-[3px] lg:h-20" key={item} />
        ))}
      </div>
    </div>
  );
}
