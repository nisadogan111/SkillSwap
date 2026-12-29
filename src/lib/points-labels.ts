export const POINTS_REASONS = {
  SESSION_COMPLETED: "SESSION_COMPLETED",
  SESSION_NO_SHOW: "SESSION_NO_SHOW",
  SESSION_CANCEL_REFUND: "SESSION_CANCEL_REFUND",
} as const;

export function describePointsReason(reason: string): string {
  switch (reason) {
    case POINTS_REASONS.SESSION_COMPLETED:
      return "Oturum tamamlandı";
    case POINTS_REASONS.SESSION_NO_SHOW:
      return "Oturuma gelinmedi";
    case POINTS_REASONS.SESSION_CANCEL_REFUND:
      return "İptal iadesi";
    default:
      return reason;
  }
}
