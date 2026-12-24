import type { MatchStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Renk kodu: bekliyor = amber, kabul = yeşil, red = kırmızı, iptal = nötr gri.
export const MATCH_STATUS_META: Record<
  MatchStatus,
  {
    label: string;
    icon: string;
    variant: "pending" | "accepted" | "rejected" | "cancelled";
    accentClass: string;
    chipActiveClass: string;
  }
> = {
  PENDING: {
    label: "Bekliyor",
    icon: "⏳",
    variant: "pending",
    accentClass: "border-l-amber-400",
    chipActiveClass: "border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-100",
  },
  ACCEPTED: {
    label: "Kabul edildi",
    icon: "✓",
    variant: "accepted",
    accentClass: "border-l-emerald-500",
    chipActiveClass: "border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-400/20 dark:text-emerald-100",
  },
  REJECTED: {
    label: "Reddedildi",
    icon: "✕",
    variant: "rejected",
    accentClass: "border-l-rose-500",
    chipActiveClass: "border-rose-500 bg-rose-100 text-rose-900 dark:bg-rose-400/20 dark:text-rose-100",
  },
  CANCELLED: {
    label: "İptal edildi",
    icon: "–",
    variant: "cancelled",
    accentClass: "border-l-muted-foreground/40",
    chipActiveClass: "border-muted-foreground/50 bg-muted text-foreground",
  },
};

export function MatchStatusBadge({
  status,
  className,
}: {
  status: MatchStatus;
  className?: string;
}) {
  const meta = MATCH_STATUS_META[status];
  return (
    <Badge variant={meta.variant} className={cn("shrink-0", className)}>
      <span aria-hidden="true">{meta.icon}</span>
      {meta.label}
    </Badge>
  );
}
