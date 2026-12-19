import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="shell py-8 lg:py-12">
      <Skeleton className="h-12 w-72 lg:h-16" />
      <div className="mt-16 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-6">
        {[...Array(6).keys()].map((item) => (
          <Skeleton className="aspect-square rounded-sm" key={item} />
        ))}
      </div>
    </div>
  );
}
