import { Skeleton } from "@/components/ui/skeleton";

export default function AuthLoading() {
  return (
    <div className="w-full max-w-md space-y-4" aria-busy="true">
      <Skeleton className="mx-auto h-8 w-40" />
      <Skeleton className="h-4 w-64 max-w-full mx-auto" />
      <div className="space-y-3 rounded-2xl border p-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-32" />
      </div>
      <p className="sr-only">Form yükleniyor…</p>
    </div>
  );
}
