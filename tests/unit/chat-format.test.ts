import { describe, expect, it } from "vitest";

import { dayKey, formatDayLabel, formatListTime, formatTime } from "@/components/messages/chat-format";

// Saatler her zaman Europe/Istanbul (UTC+3) ile biçimlenir.
const NOW = new Date("2026-12-24T10:00:00Z");

describe("chat-format", () => {
  it("saati İstanbul saatine göre biçimler", () => {
    expect(formatTime("2026-12-24T10:05:00Z")).toBe("13:05");
  });

  it("UTC gece yarısı sınırında İstanbul gününü kullanır", () => {
    // UTC'de 23 Aralık ama İstanbul'da 24 Aralık 01:30.
    expect(dayKey("2026-12-23T22:30:00Z")).toBe("2026-12-24");
  });

  it("bugün / dün / daha eski etiketleri", () => {
    expect(formatDayLabel("2026-12-24T05:00:00Z", NOW)).toBe("Bugün");
    expect(formatDayLabel("2026-12-23T05:00:00Z", NOW)).toBe("Dün");
    expect(formatDayLabel("2026-12-20T05:00:00Z", NOW)).toBe("20 Aralık 2026");
  });

  it("yıl dönümünde dün doğru hesaplanır", () => {
    const newYear = new Date("2027-01-01T09:00:00Z");
    expect(formatDayLabel("2026-12-31T09:00:00Z", newYear)).toBe("Dün");
  });

  it("gelen kutusunda bugünse saat, değilse kısa tarih gösterir", () => {
    expect(formatListTime("2026-12-24T07:00:00Z", NOW)).toBe("10:00");
    expect(formatListTime("2026-12-01T07:00:00Z", NOW)).toMatch(/^1 Ara/);
  });
});
