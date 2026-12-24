import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getClientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";

const WINDOW = { limit: 3, windowMs: 60_000 };
let keyCounter = 0;
const uniqueKey = () => `test:${++keyCounter}`;

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("limite kadar izin verir, sonra engeller", () => {
    const key = uniqueKey();
    expect(rateLimit(key, WINDOW)).toMatchObject({ success: true, remaining: 2 });
    expect(rateLimit(key, WINDOW)).toMatchObject({ success: true, remaining: 1 });
    expect(rateLimit(key, WINDOW)).toMatchObject({ success: true, remaining: 0 });

    const blocked = rateLimit(key, WINDOW);
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(60);
  });

  it("engellenen istekler sayacı artırmaz ve pencere bitince sıfırlanır", () => {
    const key = uniqueKey();
    for (let i = 0; i < 10; i++) rateLimit(key, WINDOW);

    vi.advanceTimersByTime(30_000);
    expect(rateLimit(key, WINDOW).retryAfterSeconds).toBe(30);

    vi.advanceTimersByTime(30_000);
    expect(rateLimit(key, WINDOW)).toMatchObject({ success: true, remaining: 2 });
  });

  it("farklı anahtarlar birbirini etkilemez", () => {
    const a = uniqueKey();
    const b = uniqueKey();
    for (let i = 0; i < 3; i++) rateLimit(a, WINDOW);
    expect(rateLimit(a, WINDOW).success).toBe(false);
    expect(rateLimit(b, WINDOW).success).toBe(true);
  });

  it("resetRateLimit sayacı temizler", () => {
    const key = uniqueKey();
    for (let i = 0; i < 3; i++) rateLimit(key, WINDOW);
    resetRateLimit(key);
    expect(rateLimit(key, WINDOW).success).toBe(true);
  });

  it("limit 1 olan pencerede ikinci istek engellenir", () => {
    const key = uniqueKey();
    expect(rateLimit(key, { limit: 1, windowMs: 1000 }).success).toBe(true);
    expect(rateLimit(key, { limit: 1, windowMs: 1000 }).success).toBe(false);
  });
});

describe("getClientIp", () => {
  it("X-Forwarded-For listesindeki ilk adresi kullanır", () => {
    const headers = new Headers({ "x-forwarded-for": " 1.2.3.4 , 10.0.0.1" });
    expect(getClientIp(headers)).toBe("1.2.3.4");
  });

  it("X-Forwarded-For yoksa X-Real-IP'ye düşer", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
  });

  it("başlık yoksa veya boşsa 'unknown' döner", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
    expect(getClientIp(new Headers({ "x-forwarded-for": " , " }))).toBe("unknown");
  });

  it("aşırı uzun sahte başlığı kırpar (bellek şişirme)", () => {
    const headers = new Headers({ "x-forwarded-for": "a".repeat(10_000) });
    expect(getClientIp(headers).length).toBeLessThanOrEqual(45);
  });
});
