import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="space-y-4 pt-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-12 w-full max-w-xl" />
        <Skeleton className="h-20 w-full max-w-2xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
      <p className="text-sm text-muted-foreground">Sayfa yükleniyor…</p>
    </div>
  );
}
