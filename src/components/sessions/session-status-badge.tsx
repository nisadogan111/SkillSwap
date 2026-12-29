import type { SessionStatus, SessionType } from "@prisma/client";

import { Badge } from "@/components/ui/badge";

export const SESSION_STATUS_META: Record<
  SessionStatus,
  { label: string; variant: "pending" | "accepted" | "cancelled" | "rejected" }
> = {
  PLANNED: { label: "Planlandı", variant: "pending" },
  COMPLETED: { label: "Tamamlandı", variant: "accepted" },
  CANCELLED: { label: "İptal", variant: "cancelled" },
  NO_SHOW: { label: "Gelinmedi", variant: "rejected" },
};

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  ONLINE: "Online",
  IN_PERSON: "Yüz yüze",
};

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  const meta = SESSION_STATUS_META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
