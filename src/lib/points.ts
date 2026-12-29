import type { Prisma } from "@prisma/client";

import { isPointsEnabled } from "@/lib/feature-flags";
import { POINTS_REASONS } from "@/lib/points-labels";
import { prisma } from "@/lib/prisma";
import type { PointsHistoryQuery } from "@/lib/validations/points";

export const SESSION_COMPLETE_POINTS = 10;
export const NO_SHOW_PENALTY_POINTS = -5;
export const PAIR_POINTS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const PAIR_POINTS_MAX_AWARDS = 2;

export { POINTS_REASONS, describePointsReason } from "@/lib/points-labels";
export type PointsReason = (typeof POINTS_REASONS)[keyof typeof POINTS_REASONS];

type Tx = Prisma.TransactionClient;

export async function getPointsBalance(userId: string): Promise<number> {
  const result = await prisma.pointsLedger.aggregate({
    where: { userId },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}

export type PointsLedgerItem = {
  id: string;
  amount: number;
  reason: string;
  refId: string | null;
  createdAt: string;
};

export type PointsHistoryPage = {
  balance: number;
  items: PointsLedgerItem[];
  nextCursor: string | null;
};

export async function getPointsHistory(
  userId: string,
  { cursor, limit }: PointsHistoryQuery
): Promise<PointsHistoryPage> {
  if (cursor) {
    const owned = await prisma.pointsLedger.findFirst({
      where: { id: cursor, userId },
      select: { id: true },
    });
    if (!owned) {
      return { balance: await getPointsBalance(userId), items: [], nextCursor: null };
    }
  }

  const [balance, rows] = await Promise.all([
    getPointsBalance(userId),
    prisma.pointsLedger.findMany({
      where: { userId },
      select: { id: true, amount: true, reason: true, refId: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    }),
  ]);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    balance,
    items: page.map((row) => ({
      id: row.id,
      amount: row.amount,
      reason: row.reason,
      refId: row.refId,
      createdAt: row.createdAt.toISOString(),
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  totalPoints: number;
};

// Sıralama salt okunurdur: toplam, points_ledger üzerinde SUM(amount) ile hesaplanır.
// Yalnızca pozitif bakiyeli kullanıcılar listelenir; eşit puanlılar aynı sırayı paylaşır.
export async function getPointsLeaderboard(limit: number): Promise<LeaderboardEntry[]> {
  const groups = await prisma.pointsLedger.groupBy({
    by: ["userId"],
    _sum: { amount: true },
    having: { amount: { _sum: { gt: 0 } } },
    orderBy: [{ _sum: { amount: "desc" } }, { userId: "asc" }],
    take: limit,
  });
  if (groups.length === 0) return [];

  const users = await prisma.user.findMany({
    where: { id: { in: groups.map((group) => group.userId) } },
    select: { id: true, name: true },
  });
  const names = new Map(users.map((user) => [user.id, user.name]));

  const entries: LeaderboardEntry[] = [];
  for (const group of groups) {
    const name = names.get(group.userId);
    if (name === undefined) continue;
    const totalPoints = group._sum.amount ?? 0;
    const previous = entries[entries.length - 1];
    entries.push({
      rank: previous?.totalPoints === totalPoints ? previous.rank : entries.length + 1,
      userId: group.userId,
      name,
      totalPoints,
    });
  }
  return entries;
}

// Eşleşme listesinde gösterilecek puanlar. Bayrak kapalıysa veya okuma başarısızsa
// null döner; eşleşme listesi puansız çalışmaya devam eder.
export async function getDisplayPoints(
  userIds: string[]
): Promise<Map<string, number> | null> {
  if (!isPointsEnabled() || userIds.length === 0) return null;

  try {
    const groups = await prisma.pointsLedger.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds } },
      _sum: { amount: true },
    });
    const totals = new Map(userIds.map((id) => [id, 0]));
    for (const group of groups) totals.set(group.userId, group._sum.amount ?? 0);
    return totals;
  } catch (error) {
    console.error("[getDisplayPoints] Kullanıcı puanları okunamadı:", error);
    return null;
  }
}

async function pairAwardCount(
  tx: Tx,
  userAId: string,
  userBId: string,
  since: Date
): Promise<number> {
  const rows = await tx.pointsLedger.findMany({
    where: {
      reason: POINTS_REASONS.SESSION_COMPLETED,
      createdAt: { gte: since },
      userId: { in: [userAId, userBId] },
      refId: { not: null },
    },
    select: { refId: true, userId: true },
  });

  const sessionIds = Array.from(
    new Set(rows.map((row) => row.refId).filter((id): id is string => Boolean(id)))
  );
  if (sessionIds.length === 0) return 0;

  const sessions = await tx.skillSession.findMany({
    where: {
      id: { in: sessionIds },
      OR: [
        { hostId: userAId, guestId: userBId },
        { hostId: userBId, guestId: userAId },
      ],
    },
    select: { id: true },
  });

  return sessions.length;
}

async function writeLedgerEntries(
  tx: Tx,
  entries: Array<{ userId: string; amount: number; reason: string; refId: string }>
) {
  if (entries.length === 0) return 0;
  // (user_id, reason, ref_id) tekil kısıtı mükerrer kaydı veritabanında engeller.
  const { count } = await tx.pointsLedger.createMany({
    data: entries,
    skipDuplicates: true,
  });
  return count;
}

export async function awardSessionCompletedPoints(
  tx: Tx,
  session: { id: string; hostId: string; guestId: string }
): Promise<{ awarded: boolean; skippedReason?: "DISABLED" | "PAIR_LIMIT" | "DUPLICATE" }> {
  if (!isPointsEnabled()) return { awarded: false, skippedReason: "DISABLED" };

  // Aynı çiftin eşzamanlı tamamlamaları sıraya girer; dönem sınırı aşılamaz.
  const pairKey = `points-pair:${[session.hostId, session.guestId].sort().join(":")}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${pairKey}))`;

  const duplicate = await tx.pointsLedger.findFirst({
    where: { refId: session.id, reason: POINTS_REASONS.SESSION_COMPLETED },
    select: { id: true },
  });
  if (duplicate) return { awarded: false, skippedReason: "DUPLICATE" };

  const since = new Date(Date.now() - PAIR_POINTS_WINDOW_MS);
  const awards = await pairAwardCount(tx, session.hostId, session.guestId, since);
  if (awards >= PAIR_POINTS_MAX_AWARDS) {
    return { awarded: false, skippedReason: "PAIR_LIMIT" };
  }

  const written = await writeLedgerEntries(tx, [
    {
      userId: session.hostId,
      amount: SESSION_COMPLETE_POINTS,
      reason: POINTS_REASONS.SESSION_COMPLETED,
      refId: session.id,
    },
    {
      userId: session.guestId,
      amount: SESSION_COMPLETE_POINTS,
      reason: POINTS_REASONS.SESSION_COMPLETED,
      refId: session.id,
    },
  ]);

  return written > 0 ? { awarded: true } : { awarded: false, skippedReason: "DUPLICATE" };
}

export async function applyNoShowPoints(
  tx: Tx,
  session: { id: string; hostId: string; guestId: string },
  noShowUserId: string
): Promise<void> {
  if (!isPointsEnabled()) return;

  await writeLedgerEntries(tx, [
    {
      userId: noShowUserId,
      amount: NO_SHOW_PENALTY_POINTS,
      reason: POINTS_REASONS.SESSION_NO_SHOW,
      refId: session.id,
    },
  ]);
}

// Tamamlanmış bir oturum sonradan iptal edilirse yazılmış puanlar ters kayıtla iade edilir.
export async function refundSessionPoints(
  tx: Tx,
  sessionId: string
): Promise<void> {
  if (!isPointsEnabled()) return;

  const existing = await tx.pointsLedger.findMany({
    where: {
      refId: sessionId,
      reason: { in: [POINTS_REASONS.SESSION_COMPLETED, POINTS_REASONS.SESSION_NO_SHOW] },
    },
    select: { userId: true, amount: true },
  });

  const totals = new Map<string, number>();
  for (const row of existing) {
    totals.set(row.userId, (totals.get(row.userId) ?? 0) + row.amount);
  }

  await writeLedgerEntries(
    tx,
    Array.from(totals, ([userId, total]) => ({
      userId,
      amount: -total,
      reason: POINTS_REASONS.SESSION_CANCEL_REFUND,
      refId: sessionId,
    }))
  );
}
