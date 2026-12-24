import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl bg-gradient-to-r from-secondary via-[#dde3ee]/25 to-[#ff4fd8]/20",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
