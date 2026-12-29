import type { Prisma } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  awardSessionCompletedPoints,
  getPointsBalance,
  refundSessionPoints,
} from "@/lib/points";
import { applySessionAction, createSession } from "@/lib/sessions";

type LedgerRow = { userId: string; amount: number; reason: string; refId: string };
type SessionRow = {
  id: string;
  hostId: string;
  guestId: string;
  status: string;
  [key: string]: unknown;
};

// (user_id, reason, ref_id) tekil kısıtını taklit eden bellek içi veritabanı.
const db = vi.hoisted(() => {
  const state = {
    ledger: [] as Array<{ userId: string; amount: number; reason: string; refId: string }>,
    sessions: [] as Array<{ id: string; hostId: string; guestId: string; status: string }>,
  };
  type Where = {
    id?: string | { in: string[] };
    userId?: string | { in: string[] };
    reason?: string | { in: string[] };
    refId?: string | { not: null };
    status?: string;
  };
  const matches = (filter: string | { in: string[] } | undefined, value: string) =>
    filter === undefined ||
    (typeof filter === "string" ? filter === value : filter.in.includes(value));
  const findLedger = (where: Where) =>
    state.ledger.filter(
      (row) =>
        matches(where.userId, row.userId) &&
        matches(where.reason, row.reason) &&
        (typeof where.refId !== "string" || row.refId === where.refId)
    );
  const findSession = (where: Where) =>
    state.sessions.find((row) => matches(where.id, row.id)) ?? null;

  const client = {
    $executeRaw: async () => 1,
    $transaction: async (fn: (tx: unknown) => unknown) => fn(client),
    pointsLedger: {
      aggregate: async ({ where }: { where: Where }) => ({
        _sum: { amount: findLedger(where).reduce((sum, row) => sum + row.amount, 0) },
      }),
      findMany: async ({ where }: { where: Where }) => findLedger(where),
      findFirst: async ({ where }: { where: Where }) => findLedger(where)[0] ?? null,
      createMany: async ({ data }: { data: typeof state.ledger }) => {
        let count = 0;
        for (const row of data) {
          if (findLedger(row).length > 0) continue;
          state.ledger.push(row);
          count += 1;
        }
        return { count };
      },
    },
    skillSession: {
      findMany: async ({ where }: { where: Where }) =>
        state.sessions.filter((row) => matches(where.id, row.id)),
      findFirst: async ({ where }: { where: Where }) => {
        const row = findSession(where);
        return row ? { ...row } : null;
      },
      findUniqueOrThrow: async ({ where }: { where: Where }) => findSession(where),
      updateMany: async ({ where, data }: { where: Where; data: object }) => {
        const row = findSession(where);
        if (!row || row.status !== where.status) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      },
    },
  };
  return { state, client };
});

vi.mock("@/lib/prisma", () => ({ prisma: db.client }));

const tx = db.client as unknown as Prisma.TransactionClient;
const ledger = (): LedgerRow[] => db.state.ledger;

function addSession(id: string): SessionRow {
  const now = new Date();
  const row: SessionRow = {
    id,
    matchId: "m1",
    hostId: "u1",
    guestId: "u2",
    type: "IN_PERSON",
    meetingLink: null,
    scheduledAt: now,
    status: "PLANNED",
    notes: null,
    completedAt: null,
    cancelledAt: null,
    noShowAt: null,
    noShowUserId: null,
    createdAt: now,
    host: { id: "u1", name: "A", avatarUrl: null },
    guest: { id: "u2", name: "B", avatarUrl: null },
  };
  db.state.sessions.push(row);
  return row;
}

beforeEach(() => {
  db.state.ledger.length = 0;
  db.state.sessions.length = 0;
  vi.stubEnv("POINTS_ENABLED", "true");
  vi.stubEnv("ONLINE_SESSIONS", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("oturum puanları", () => {
  it("tamamlanan oturum iki tarafa +10 yazar ve bakiye ledger'dan hesaplanır", async () => {
    addSession("s1");
    const result = await applySessionAction("s1", "u1", "COMPLETE");
    expect(result).toMatchObject({ ok: true, pointsAwarded: true });
    expect(ledger()).toHaveLength(2);
    expect(await getPointsBalance("u1")).toBe(10);
    expect(await getPointsBalance("u2")).toBe(10);
  });

  it("aynı oturum için mükerrer puan yazmaz", async () => {
    const session = addSession("s1");
    await applySessionAction("s1", "u1", "COMPLETE");
    expect(await applySessionAction("s1", "u2", "COMPLETE")).toMatchObject({ ok: false });
    expect(await awardSessionCompletedPoints(tx, session)).toEqual({
      awarded: false,
      skippedReason: "DUPLICATE",
    });
    expect(ledger()).toHaveLength(2);
  });

  it("tamamlanmış oturum iptalinde puan bir kez geri alınır", async () => {
    addSession("s1");
    await applySessionAction("s1", "u1", "COMPLETE");
    await applySessionAction("s1", "u1", "CANCEL");
    await refundSessionPoints(tx, "s1");
    expect(ledger().filter((row) => row.reason === "SESSION_CANCEL_REFUND")).toHaveLength(2);
    expect(await getPointsBalance("u1")).toBe(0);
  });

  it("no-show gelmeyen taraftan 5 puan düşer", async () => {
    addSession("s1");
    await applySessionAction("s1", "u1", "NO_SHOW");
    expect(await getPointsBalance("u2")).toBe(-5);
    expect(await getPointsBalance("u1")).toBe(0);
  });

  it("aynı çift için dönem sınırını uygular", async () => {
    for (const id of ["s1", "s2", "s3"]) addSession(id);
    await applySessionAction("s1", "u1", "COMPLETE");
    await applySessionAction("s2", "u1", "COMPLETE");
    expect(await applySessionAction("s3", "u1", "COMPLETE")).toMatchObject({
      ok: true,
      pointsAwarded: false,
      pairLimitReached: true,
    });
    expect(await getPointsBalance("u1")).toBe(20);
  });

  it("POINTS_ENABLED kapalıyken oturum tamamlanır ama puan yazılmaz", async () => {
    vi.stubEnv("POINTS_ENABLED", "false");
    const session = addSession("s1");
    expect(await applySessionAction("s1", "u1", "COMPLETE")).toMatchObject({ ok: true });
    expect(session.status).toBe("COMPLETED");
    expect(ledger()).toHaveLength(0);
  });
});

describe("ONLINE_SESSIONS bayrağı", () => {
  it("kapalıyken online oturum oluşturmaz", async () => {
    vi.stubEnv("ONLINE_SESSIONS", "false");
    const result = await createSession("u1", {
      matchId: "m1",
      type: "ONLINE",
      meetingLink: "https://meet.jit.si/skillswap",
      scheduledAt: "2026-12-30T12:00:00.000Z",
      notes: null,
    });
    expect(result).toEqual({ ok: false, reason: "ONLINE_DISABLED" });
  });
});
