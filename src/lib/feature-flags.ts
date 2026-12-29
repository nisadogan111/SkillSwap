// Faz 17-18 özellik bayrakları. Kapalıyken mevcut 1-16 davranışı korunur.
// Boş veya tanımsız değer açık kabul edilir; kapatmak için false / 0 / off yazılır.

function isEnabled(raw: string | undefined, defaultEnabled = true): boolean {
  if (raw === undefined || raw.trim() === "") return defaultEnabled;
  return !["0", "false", "off", "no"].includes(raw.trim().toLowerCase());
}

export function isOnlineSessionsEnabled(): boolean {
  return isEnabled(process.env.ONLINE_SESSIONS);
}

export function isPointsEnabled(): boolean {
  return isEnabled(process.env.POINTS_ENABLED);
}
