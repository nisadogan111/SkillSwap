import { describe, expect, it } from "vitest";

import {
  createMatchSchema,
  matchActionSchema,
  matchHistoryQuerySchema,
  matchSuggestionsQuerySchema,
} from "@/lib/validations/match";
import {
  markNotificationsReadSchema,
  notificationsQuerySchema,
} from "@/lib/validations/notification";

describe("createMatchSchema", () => {
  it("boş notu null'a çevirir", () => {
    expect(createMatchSchema.parse({ receiverId: "u1", note: "   " }).note).toBeNull();
  });

  it("uzun notu ve boş alıcıyı reddeder", () => {
    expect(createMatchSchema.safeParse({ receiverId: "u1", note: "a".repeat(301) }).success).toBe(false);
    expect(createMatchSchema.safeParse({ receiverId: "  " }).success).toBe(false);
  });
});

describe("matchActionSchema", () => {
  it.each(["ACCEPT", "REJECT", "CANCEL"])("%s işlemini kabul eder", (action) => {
    expect(matchActionSchema.safeParse({ action }).success).toBe(true);
  });

  it.each(["accept", "DELETE", "", null])("geçersiz işlemi reddeder: %j", (action) => {
    expect(matchActionSchema.safeParse({ action }).success).toBe(false);
  });
});

describe("matchHistoryQuerySchema", () => {
  it("geçersiz filtreleri hata yerine varsayılana düşürür", () => {
    expect(
      matchHistoryQuerySchema.parse({ status: "HACKED", direction: "x", limit: "9999", cursor: "" })
    ).toEqual({ status: undefined, direction: "all", limit: 10, cursor: undefined });
  });
});

describe("matchSuggestionsQuerySchema", () => {
  it("sınır dışı limiti reddeder", () => {
    expect(matchSuggestionsQuerySchema.safeParse({ limit: "31" }).success).toBe(false);
    expect(matchSuggestionsQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
    expect(matchSuggestionsQuerySchema.parse({}).limit).toBe(12);
  });
});

describe("bildirim şemaları", () => {
  it("ya ids ya da all: true kabul eder", () => {
    expect(markNotificationsReadSchema.safeParse({ ids: ["n1"] }).success).toBe(true);
    expect(markNotificationsReadSchema.safeParse({ all: true }).success).toBe(true);
  });

  it.each([
    [{}],
    [{ ids: [] }],
    [{ all: false }],
    [{ all: "true" }],
    [{ ids: "n1" }],
    [{ ids: Array.from({ length: 51 }, (_, i) => `n${i}`) }],
  ])("geçersiz gövdeyi reddeder: %j", (input) => {
    expect(markNotificationsReadSchema.safeParse(input).success).toBe(false);
  });

  it("geçersiz limiti varsayılana düşürür", () => {
    expect(notificationsQuerySchema.parse({ limit: "-1" }).limit).toBe(10);
  });
});
