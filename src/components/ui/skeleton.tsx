import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "btn-chrome animate-pulse rounded-2xl bg-gradient-to-r from-secondary via-white/70 to-accent/20 dark:via-white/10",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
