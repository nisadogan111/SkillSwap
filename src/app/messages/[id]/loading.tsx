import { Skeleton } from "@/components/ui/skeleton";

export default function ConversationLoading() {
  return (
    <div
      className="mx-auto flex h-dvh w-full max-w-3xl flex-col glass-panel sm:border-x"
      aria-busy="true"
    >
      <div className="flex items-center gap-3 border-b px-3 py-2.5 sm:px-5">
        <Skeleton className="h-9 w-9" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-9 w-9 rounded-full" />
      </div>

      <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-4 sm:px-5">
        <Skeleton className="h-10 w-1/2 rounded-2xl" />
        <Skeleton className="ml-auto h-10 w-2/5 rounded-2xl" />
        <Skeleton className="h-16 w-3/5 rounded-2xl" />
        <Skeleton className="ml-auto h-10 w-1/3 rounded-2xl" />
        <Skeleton className="h-10 w-2/5 rounded-2xl" />
      </div>

      <div className="border-t px-3 py-3 sm:px-5">
        <div className="flex items-end gap-2">
          <Skeleton className="h-11 flex-1 rounded-2xl" />
          <Skeleton className="h-11 w-11 rounded-full" />
        </div>
      </div>
    </div>
  );
}
