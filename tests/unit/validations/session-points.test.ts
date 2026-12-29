import { afterEach, describe, expect, it, vi } from "vitest";

import { isAllowedMeetingLink, createSessionSchema, sessionActionSchema } from "@/lib/validations/session";
import { pointsHistoryQuerySchema } from "@/lib/validations/points";
import { describePointsReason } from "@/lib/points-labels";
import { isOnlineSessionsEnabled, isPointsEnabled } from "@/lib/feature-flags";

describe("createSessionSchema", () => {
  it("yüz yüze oturumda link istemez", () => {
    const parsed = createSessionSchema.parse({
      matchId: "match_1",
      type: "IN_PERSON",
      scheduledAt: "2026-12-30T12:00:00.000Z",
    });
    expect(parsed.meetingLink).toBeNull();
  });

  it("tür verilmezse varsayılan in_person olur", () => {
    const parsed = createSessionSchema.parse({
      matchId: "match_1",
      scheduledAt: "2026-12-30T12:00:00.000Z",
    });
    expect(parsed.type).toBe("IN_PERSON");
    expect(parsed.meetingLink).toBeNull();
  });

  it("online oturumda https link ister", () => {
    expect(
      createSessionSchema.safeParse({
        matchId: "match_1",
        type: "ONLINE",
        scheduledAt: "2026-12-30T12:00:00.000Z",
      }).success
    ).toBe(false);

    expect(
      createSessionSchema.safeParse({
        matchId: "match_1",
        type: "ONLINE",
        meetingLink: "https://meet.google.com/abc-defg-hij",
        scheduledAt: "2026-12-30T12:00:00.000Z",
      }).success
    ).toBe(true);

    expect(
      createSessionSchema.parse({
        matchId: "match_1",
        type: "online",
        meetingLink: "https://meet.jit.si/skillswap",
        scheduledAt: "2026-12-30T12:00:00.000Z",
      }).type
    ).toBe("ONLINE");
  });

  it("formun doğrulanmış çıktısı sunucuda yeniden kabul edilir", () => {
    const clientOutput = createSessionSchema.parse({
      matchId: "match_1",
      type: "IN_PERSON",
      meetingLink: null,
      scheduledAt: "2026-12-30T12:00:00.000Z",
      notes: "",
    });
    const body = JSON.parse(JSON.stringify(clientOutput));
    expect(createSessionSchema.parse(body)).toEqual(clientOutput);
  });

  it("meeting_link alan adını da kabul eder", () => {
    const parsed = createSessionSchema.parse({
      matchId: "match_1",
      type: "online",
      meeting_link: "https://meet.jit.si/skillswap",
      scheduledAt: "2026-12-30T12:00:00.000Z",
    });
    expect(parsed.meetingLink).toBe("https://meet.jit.si/skillswap");
  });

  it.each(["1", "yarın", "+275760-09-13T00:00:00.000Z", "0001-01-01T00:00:00.000Z"])(
    "geçersiz veya aralık dışı tarihi reddeder: %s",
    (scheduledAt) => {
      expect(createSessionSchema.safeParse({ matchId: "match_1", scheduledAt }).success).toBe(false);
    }
  );

  it("javascript ve http linklerini reddeder", () => {
    expect(isAllowedMeetingLink("javascript:alert(1)")).toBe(false);
    expect(isAllowedMeetingLink("http://meet.google.com/abc")).toBe(false);
    expect(isAllowedMeetingLink("https://meet.jit.si/skillswap")).toBe(true);
  });
});

describe("sessionActionSchema", () => {
  it.each(["COMPLETE", "CANCEL", "NO_SHOW"])("%s işlemini kabul eder", (action) => {
    expect(sessionActionSchema.safeParse({ action }).success).toBe(true);
  });
});

describe("pointsHistoryQuerySchema", () => {
  it("geçersiz limiti varsayılana düşürür", () => {
    expect(pointsHistoryQuerySchema.parse({ limit: "9999" }).limit).toBe(20);
  });
});

describe("describePointsReason", () => {
  it("bilinen nedenleri Türkçe yazar", () => {
    expect(describePointsReason("SESSION_COMPLETED")).toBe("Oturum tamamlandı");
    expect(describePointsReason("SESSION_CANCEL_REFUND")).toBe("İptal iadesi");
  });
});

describe("feature flags", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("varsayılan olarak açıktır", () => {
    vi.stubEnv("ONLINE_SESSIONS", "");
    vi.stubEnv("POINTS_ENABLED", "");
    expect(isOnlineSessionsEnabled()).toBe(true);
    expect(isPointsEnabled()).toBe(true);
  });

  it("false ile kapatılır", () => {
    vi.stubEnv("ONLINE_SESSIONS", "false");
    vi.stubEnv("POINTS_ENABLED", "false");
    expect(isOnlineSessionsEnabled()).toBe(false);
    expect(isPointsEnabled()).toBe(false);
  });
});
