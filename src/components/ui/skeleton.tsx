import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl bg-gradient-to-r from-secondary via-[#eadde4]/25 to-[#e8b4c4]/20",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
