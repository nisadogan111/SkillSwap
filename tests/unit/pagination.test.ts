import { describe, expect, it } from "vitest";

import { CURSOR_MAX_LENGTH, decodeCursor, encodeCursor } from "@/lib/pagination";

const b64 = (value: string) => Buffer.from(value, "utf8").toString("base64url");

describe("keyset cursor", () => {
  it("encode → decode gidiş-dönüşü kayıpsızdır", () => {
    const cursor = { at: new Date("2026-12-24T03:17:00.123Z"), id: "clx123" };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it("id içinde | olsa bile ilk ayırıcıya göre böler", () => {
    const cursor = { at: new Date("2026-01-01T00:00:00Z"), id: "a|b" };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it.each([
    ["boş", ""],
    ["base64 değil", "!!!"],
    ["ayırıcı yok", b64("2026-01-01T00:00:00Z")],
    ["tarih yok", b64("|id")],
    ["geçersiz tarih", b64("dün|id")],
    ["boş id", b64("2026-01-01T00:00:00Z|")],
    ["64'ten uzun id", b64(`2026-01-01T00:00:00Z|${"x".repeat(65)}`)],
    ["aşırı uzun cursor", "a".repeat(CURSOR_MAX_LENGTH + 1)],
  ])("bozuk cursor null döner: %s", (_label, value) => {
    expect(decodeCursor(value)).toBeNull();
  });
});
