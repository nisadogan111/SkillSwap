// Sabit saat dilimi: sunucu ve tarayıcı aynı metni üretir (hydration uyumsuzluğu olmaz).
const TIME_ZONE = "Europe/Istanbul";

const timeFormatter = new Intl.DateTimeFormat("tr-TR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

const dayLabelFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const shortDateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const fullFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: TIME_ZONE,
});

export function formatTime(iso: string) {
  return timeFormatter.format(new Date(iso));
}

export function formatFull(iso: string) {
  return fullFormatter.format(new Date(iso));
}

// "2026-12-24" biçiminde, gün ayırıcılarını gruplamak için.
export function dayKey(iso: string) {
  return dayKeyFormatter.format(new Date(iso));
}

export function formatDayLabel(iso: string, now = new Date()) {
  const key = dayKey(iso);
  if (key === dayKeyFormatter.format(now)) return "Bugün";
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (key === dayKeyFormatter.format(yesterday)) return "Dün";
  return dayLabelFormatter.format(new Date(iso));
}

// Gelen kutusu: bugünse saat, değilse kısa tarih.
export function formatListTime(iso: string, now = new Date()) {
  return dayKey(iso) === dayKeyFormatter.format(now)
    ? formatTime(iso)
    : shortDateFormatter.format(new Date(iso));
}
