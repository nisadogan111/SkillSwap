// Eşleşme durumu değiştiğinde bildirim zilinin sayacı beklemeden yenilenir.
export const NOTIFICATIONS_REFRESH_EVENT = "skillswap:notifications-refresh";

export function requestNotificationsRefresh() {
  window.dispatchEvent(new Event(NOTIFICATIONS_REFRESH_EVENT));
}
