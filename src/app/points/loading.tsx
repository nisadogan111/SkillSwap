import { Skeleton } from "@/components/ui/skeleton";

export default function PointsLoading() {
  return (
    <div className="page-shell max-w-3xl gap-8" aria-busy="true">
      <Skeleton className="h-6 w-24" />
      <div className="space-y-2">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
