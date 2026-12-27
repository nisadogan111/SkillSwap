import { Skeleton } from "@/components/ui/skeleton";

export default function SkillBrowseLoading() {
  return (
    <div className="page-shell gap-8" aria-busy="true">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-6 w-24" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-16" />
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-44" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-4 rounded-lg border p-4">
          <Skeleton className="h-10 w-full" />
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-9 w-full sm:w-48" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
      <p className="sr-only">Topluluk becerileri yükleniyor…</p>
    </div>
  );
}
