import { SwapLogo } from "@/components/brand/swap-logo";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  logoClassName?: string;
};

export function BrandMark({ className, logoClassName }: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <SwapLogo className={cn("h-7 w-7 shrink-0", logoClassName)} />
      SkillSwap
    </span>
  );
}
