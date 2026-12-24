import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="page-shell gap-8" aria-busy="true">
      <div className="chrome-bar">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-9 w-20" />
      </div>
      <Skeleton className="h-10 w-56" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
      <p className="sr-only">Yönetim paneli yükleniyor…</p>
    </div>
  );
}
