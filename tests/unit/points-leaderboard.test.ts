import type { Prisma } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as leaderboardRoute from "@/app/api/points/leaderboard/route";
import { getMatchHistory } from "@/lib/matches";
import { awardSessionCompletedPoints, getDisplayPoints, getPointsLeaderboard } from "@/lib/points";
import {
  LEADERBOARD_DEFAULT_LIMIT,
  LEADERBOARD_MAX_LIMIT,
  leaderboardQuerySchema,
} from "@/lib/validations/points";

type LedgerRow = { userId: string; amount: number; reason: string; refId: string };
type GroupByArgs = {
  by: string[];
  where?: { userId: { in: string[] } };
  having?: { amount: { _sum: { gt: number } } };
  orderBy?: Array<{ _sum?: { amount: "asc" | "desc" }; userId?: "asc" | "desc" }>;
  take?: number;
};

// groupBy sorgusunu verilen koşullara göre uygulayan bellek içi ledger.
const db = vi.hoisted(() => {
  const state = {
    ledger: [] as Array<{ userId: string; amount: number; reason: string; refId: string }>,
    users: [] as Array<{ id: string; name: string }>,
  };
  const findLedger = (where: { refId?: unknown; userId?: string | { in: string[] }; reason?: string }) =>
    state.ledger.filter(
      (row) =>
        (typeof where.refId !== "string" || row.refId === where.refId) &&
        (!where.reason || row.reason === where.reason) &&
        (!where.userId ||
          (typeof where.userId === "string"
            ? row.userId === where.userId
            : where.userId.in.includes(row.userId)))
    );

  const groupBy = vi.fn(async (args: GroupByArgs) => {
    const sums = new Map<string, number>();
    for (const row of findLedger(args.where ?? {})) {
      sums.set(row.userId, (sums.get(row.userId) ?? 0) + row.amount);
    }
    let groups = Array.from(sums, ([userId, amount]) => ({ userId, _sum: { amount } }));
    const min = args.having?.amount._sum.gt;
    if (min !== undefined) groups = groups.filter((g) => g._sum.amount > min);
    groups.sort((a, b) => {
      for (const order of args.orderBy ?? []) {
        if (order._sum && a._sum.amount !== b._sum.amount) {
          const diff = a._sum.amount - b._sum.amount;
          return order._sum.amount === "desc" ? -diff : diff;
        }
        if (order.userId && a.userId !== b.userId) {
          const diff = a.userId.localeCompare(b.userId);
          return order.userId === "desc" ? -diff : diff;
        }
      }
      return 0;
    });
    return args.take === undefined ? groups : groups.slice(0, args.take);
  });

  const client = {
    $executeRaw: async () => 1,
    pointsLedger: {
      groupBy,
      findMany: async ({ where }: { where: Parameters<typeof findLedger>[0] }) => findLedger(where),
      findFirst: async ({ where }: { where: Parameters<typeof findLedger>[0] }) =>
        findLedger(where)[0] ?? null,
      createMany: async ({ data }: { data: typeof state.ledger }) => {
        state.ledger.push(...data);
        return { count: data.length };
      },
    },
    skillSession: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.map((id) => ({ id })),
    },
    match: { findMany: vi.fn() },
    user: {
      findMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) =>
        state.users.filter((user) => where.id.in.includes(user.id))
      ),
    },
  };
  return { state, client, auth: vi.fn(), consumeRateLimit: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: db.client }));
vi.mock("@/auth", () => ({ auth: db.auth }));
vi.mock("@/lib/messages", () => ({ ensureConversationForMatch: vi.fn() }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  consumeRateLimit: db.consumeRateLimit,
}));

function addPoints(userId: string, ...amounts: number[]) {
  if (!db.state.users.some((user) => user.id === userId)) {
    db.state.users.push({ id: userId, name: `Kullanıcı ${userId}` });
  }
  for (const amount of amounts) {
    const row: LedgerRow = {
      userId,
      amount,
      reason: "TEST",
      refId: `r${db.state.ledger.length}`,
    };
    db.state.ledger.push(row);
  }
}

const getLeaderboard = (query = "") =>
  leaderboardRoute.GET(new Request(`http://localhost/api/points/leaderboard${query}`));

beforeEach(() => {
  vi.clearAllMocks();
  db.state.ledger = [];
  db.state.users = [];
  db.auth.mockResolvedValue({ user: { id: "viewer" } });
  db.consumeRateLimit.mockResolvedValue({ success: true });
  vi.stubEnv("POINTS_ENABLED", "true");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getPointsLeaderboard", () => {
  it("ledger toplamına göre yüksekten düşüğe sıralar", async () => {
    addPoints("a", 10);
    addPoints("b", 10, 10, 10, -5);
    addPoints("c", 10, 10);

    expect(await getPointsLeaderboard(10)).toEqual([
      { rank: 1, userId: "b", name: "Kullanıcı b", totalPoints: 25 },
      { rank: 2, userId: "c", name: "Kullanıcı c", totalPoints: 20 },
      { rank: 3, userId: "a", name: "Kullanıcı a", totalPoints: 10 },
    ]);
    expect(db.client.pointsLedger.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ["userId"], _sum: { amount: true } })
    );
  });

  it("eşit puanlı kullanıcılar aynı sırayı paylaşır", async () => {
    addPoints("b", 20);
    addPoints("a", 20);
    addPoints("c", 10);
    const entries = await getPointsLeaderboard(10);
    expect(entries.map((e) => [e.userId, e.rank])).toEqual([
      ["a", 1],
      ["b", 1],
      ["c", 3],
    ]);
  });

  it("sıfır ve negatif bakiyeyi listelemez, limiti uygular", async () => {
    addPoints("a", 10, -10);
    addPoints("b", -5);
    addPoints("c", 30);
    addPoints("d", 10);
    expect((await getPointsLeaderboard(10)).map((e) => e.userId)).toEqual(["c", "d"]);
    expect((await getPointsLeaderboard(1)).map((e) => e.userId)).toEqual(["c"]);
  });

  it("kayıt yoksa boş liste döner", async () => {
    expect(await getPointsLeaderboard(10)).toEqual([]);
    expect(db.client.user.findMany).not.toHaveBeenCalled();
  });

  it("kullanıcıdan yalnızca id ve ad okur", async () => {
    addPoints("a", 10);
    await getPointsLeaderboard(10);
    expect(db.client.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true, name: true } })
    );
  });

  it("anti-abuse sınırı sıralamaya yansır", async () => {
    db.state.users.push({ id: "a", name: "A" }, { id: "b", name: "B" });
    const tx = db.client as unknown as Prisma.TransactionClient;
    for (const id of ["s1", "s2", "s3"]) {
      await awardSessionCompletedPoints(tx, { id, hostId: "a", guestId: "b" });
    }
    expect((await getPointsLeaderboard(10)).map((e) => e.totalPoints)).toEqual([20, 20]);
  });
});

describe("getDisplayPoints", () => {
  it("istenen kullanıcıların toplamını, kaydı olmayana 0 döner", async () => {
    addPoints("a", 10, -5);
    addPoints("b", 10);
    const points = await getDisplayPoints(["a", "c"]);
    expect(points && Object.fromEntries(points)).toEqual({ a: 5, c: 0 });
  });

  it("POINTS_ENABLED kapalıyken sorgu yapmaz", async () => {
    vi.stubEnv("POINTS_ENABLED", "false");
    expect(await getDisplayPoints(["a"])).toBeNull();
    expect(db.client.pointsLedger.groupBy).not.toHaveBeenCalled();
  });

  it("okuma hatasında null döner", async () => {
    db.client.pointsLedger.groupBy.mockRejectedValueOnce(new Error("db down"));
    expect(await getDisplayPoints(["a"])).toBeNull();
  });
});

describe("eşleşme listesinde puan", () => {
  const user = (id: string) => ({ id, name: id, avatarUrl: null });
  const match = (id: string, other: string) => ({
    id,
    requesterId: "viewer",
    receiverId: other,
    status: "ACCEPTED",
    note: null,
    score: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
    respondedAt: null,
    requester: user("viewer"),
    receiver: user(other),
    matchSkills: [],
  });
  const query = { direction: "all" as const, limit: 10 };

  beforeEach(() => {
    db.client.match.findMany.mockResolvedValue([match("m1", "a"), match("m2", "b")]);
    addPoints("b", 10);
  });

  it("karşı kullanıcının puanını ekler, sırayı korur", async () => {
    const { items } = await getMatchHistory("viewer", query);
    expect(items.map((item) => [item.id, item.otherUser.points])).toEqual([
      ["m1", 0],
      ["m2", 10],
    ]);
  });

  it("puan sistemi kapalıyken liste puansız döner", async () => {
    vi.stubEnv("POINTS_ENABLED", "false");
    const { items } = await getMatchHistory("viewer", query);
    expect(items).toHaveLength(2);
    expect(items[0].otherUser).toEqual(user("a"));
  });
});

describe("leaderboardQuerySchema", () => {
  it("varsayılan limiti kullanır ve aralık dışını reddeder", () => {
    expect(leaderboardQuerySchema.parse({}).limit).toBe(LEADERBOARD_DEFAULT_LIMIT);
    expect(leaderboardQuerySchema.parse({ limit: "5" }).limit).toBe(5);
    for (const limit of ["0", "1.5", "abc", String(LEADERBOARD_MAX_LIMIT + 1)]) {
      expect(leaderboardQuerySchema.safeParse({ limit }).success).toBe(false);
    }
  });
});

describe("GET /api/points/leaderboard", () => {
  it("sıralamayı döner", async () => {
    addPoints("a", 10);
    addPoints("b", 20);
    const response = await getLeaderboard("?limit=1");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      items: [{ rank: 1, userId: "b", name: "Kullanıcı b", totalPoints: 20 }],
    });
  });

  it("oturum yoksa 401", async () => {
    db.auth.mockResolvedValue(null);
    expect((await getLeaderboard()).status).toBe(401);
    expect(db.client.pointsLedger.groupBy).not.toHaveBeenCalled();
  });

  it("POINTS_ENABLED kapalıyken 404", async () => {
    vi.stubEnv("POINTS_ENABLED", "false");
    expect((await getLeaderboard()).status).toBe(404);
  });

  it("hız sınırında 429", async () => {
    db.consumeRateLimit.mockResolvedValue({ success: false, retryAfterSeconds: 30 });
    expect((await getLeaderboard()).status).toBe(429);
  });

  it("geçersiz limitte 400", async () => {
    expect((await getLeaderboard("?limit=500")).status).toBe(400);
  });

  it("veritabanı hatasında 500", async () => {
    db.client.pointsLedger.groupBy.mockRejectedValueOnce(new Error("db down"));
    expect((await getLeaderboard()).status).toBe(500);
  });

  it("yalnızca okuma sunar", () => {
    expect(Object.keys(leaderboardRoute)).toEqual(["GET"]);
  });
});
