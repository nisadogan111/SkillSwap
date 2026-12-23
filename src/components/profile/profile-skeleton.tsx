import { Skeleton } from "@/components/ui/skeleton";

export function ProfileHeaderSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
      <Skeleton className="h-24 w-24 rounded-full sm:h-28 sm:w-28" />
      <div className="flex w-full flex-1 flex-col items-center gap-3 sm:items-start">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-4/5 max-w-sm" />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton({ withForm = false }: { withForm?: boolean }) {
  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6"
      aria-busy="true"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-9 w-24" />
      </div>
      <div className="rounded-xl border p-6">
        <ProfileHeaderSkeleton />
      </div>
      {withForm ? (
        <div className="space-y-4 rounded-xl border p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-10 w-32" />
        </div>
      ) : null}
      <p className="sr-only">Profil yükleniyor…</p>
    </div>
  );
}
