import type {
  MatchSide,
  MatchStatus,
  NotificationType,
  Prisma,
} from "@prisma/client";

import { ensureConversationForMatch } from "@/lib/messages";
import { getDisplayPoints } from "@/lib/points";
import { prisma } from "@/lib/prisma";
import type { MatchAction, MatchHistoryQuery } from "@/lib/validations/match";

export const matchSummarySelect = {
  id: true,
  requesterId: true,
  receiverId: true,
  status: true,
  note: true,
  score: true,
  createdAt: true,
} satisfies Prisma.MatchSelect;

const matchUserSelect = {
  id: true,
  name: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

export const matchDetailSelect = {
  ...matchSummarySelect,
  updatedAt: true,
  respondedAt: true,
  requester: { select: matchUserSelect },
  receiver: { select: matchUserSelect },
  matchSkills: {
    select: {
      taughtBy: true,
      skill: { select: { id: true, name: true, category: true } },
    },
  },
} satisfies Prisma.MatchSelect;

export type MatchDetailDto = Prisma.MatchGetPayload<{
  select: typeof matchDetailSelect;
}>;

// Katılımcı koşulu sorgunun içindedir: üçüncü kişiler için kayıt hiç dönmez (404, varlık sızmaz).
export async function getMatchForParticipant(
  matchId: string,
  userId: string
): Promise<MatchDetailDto | null> {
  return prisma.match.findFirst({
    where: {
      id: matchId,
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    select: matchDetailSelect,
  });
}

export type MatchSummaryDto = Prisma.MatchGetPayload<{
  select: typeof matchSummarySelect;
}>;

export type ExistingMatchRelation = {
  id: string;
  status: MatchStatus;
  direction: "SENT" | "RECEIVED";
};

// İki kullanıcı arasındaki aktif (veya en güncel) takas isteğini dar select ile getirir.
export async function getMatchBetweenUsers(
  currentUserId: string,
  otherUserId: string
): Promise<ExistingMatchRelation | null> {
  if (currentUserId === otherUserId) return null;

  const matches = await prisma.match.findMany({
    where: {
      OR: [
        { requesterId: currentUserId, receiverId: otherUserId },
        { requesterId: otherUserId, receiverId: currentUserId },
      ],
    },
    select: {
      id: true,
      requesterId: true,
      status: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
    take: 2,
  });

  if (matches.length === 0) return null;

  // Aktif (ACCEPTED veya PENDING) bir eşleşme varsa önceliklidir.
  const active =
    matches.find((m) => m.status === "ACCEPTED") ??
    matches.find((m) => m.status === "PENDING") ??
    matches[0];

  return {
    id: active.id,
    status: active.status,
    direction: active.requesterId === currentUserId ? "SENT" : "RECEIVED",
  };
}

// ---------------------------------------------------------------------------
// Faz 12: Kabul / red / iptal ve eşleşme geçmişi
// ---------------------------------------------------------------------------

type MatchListSkill = { id: string; name: string; category: string };

// Görüntüleyen kullanıcıya göre düzenlenmiş, JSON'a hazır (tarihler ISO) eşleşme kaydı.
export type MatchListItem = {
  id: string;
  status: MatchStatus;
  viewerRole: MatchSide;
  note: string | null;
  score: number;
  createdAt: string;
  updatedAt: string;
  respondedAt: string | null;
  // points: Faz 18 ledger toplamı; yalnızca geçmiş listesinde ve puan sistemi açıkken bulunur.
  otherUser: { id: string; name: string; avatarUrl: string | null; points?: number };
  theyTeachYou: MatchListSkill[];
  youTeachThem: MatchListSkill[];
};

export function toMatchListItem(
  match: MatchDetailDto,
  viewerId: string
): MatchListItem {
  const viewerRole: MatchSide =
    match.requesterId === viewerId ? "REQUESTER" : "RECEIVER";
  const theyTeachYou: MatchListSkill[] = [];
  const youTeachThem: MatchListSkill[] = [];
  for (const { taughtBy, skill } of match.matchSkills) {
    (taughtBy === viewerRole ? youTeachThem : theyTeachYou).push(skill);
  }

  return {
    id: match.id,
    status: match.status,
    viewerRole,
    note: match.note,
    score: match.score,
    createdAt: match.createdAt.toISOString(),
    updatedAt: match.updatedAt.toISOString(),
    respondedAt: match.respondedAt?.toISOString() ?? null,
    otherUser: viewerRole === "REQUESTER" ? match.receiver : match.requester,
    theyTeachYou,
    youTeachThem,
  };
}

// Hangi işlemi kimin yapabileceği ve sonucunda karşı tarafa giden bildirim.
const MATCH_ACTION_RULES: Record<
  MatchAction,
  { actor: MatchSide; nextStatus: MatchStatus; notification: NotificationType }
> = {
  ACCEPT: { actor: "RECEIVER", nextStatus: "ACCEPTED", notification: "MATCH_ACCEPTED" },
  REJECT: { actor: "RECEIVER", nextStatus: "REJECTED", notification: "MATCH_REJECTED" },
  CANCEL: { actor: "REQUESTER", nextStatus: "CANCELLED", notification: "MATCH_CANCELLED" },
};

export type RespondToMatchResult =
  | { ok: true; match: MatchListItem; otherUserId: string; conversationId: string | null }
  | { ok: false; reason: "NOT_FOUND" }
  | { ok: false; reason: "FORBIDDEN" }
  | { ok: false; reason: "NOT_PENDING"; status: MatchStatus };

// Durum geçişi tek bir koşullu UPDATE ile yapılır (id + rol + PENDING): iki sekmeden
// aynı anda gelen kabul/red isteklerinden yalnızca biri başarılı olur.
export async function respondToMatch(
  matchId: string,
  userId: string,
  action: MatchAction
): Promise<RespondToMatchResult> {
  const rule = MATCH_ACTION_RULES[action];
  const roleFilter =
    rule.actor === "RECEIVER" ? { receiverId: userId } : { requesterId: userId };

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const { count } = await tx.match.updateMany({
      where: { id: matchId, status: "PENDING", ...roleFilter },
      data: { status: rule.nextStatus, respondedAt: now, updatedAt: now },
    });

    if (count === 0) {
      const existing = await tx.match.findFirst({
        where: {
          id: matchId,
          OR: [{ requesterId: userId }, { receiverId: userId }],
        },
        select: { requesterId: true, status: true },
      });
      if (!existing) return { ok: false, reason: "NOT_FOUND" };
      const role: MatchSide =
        existing.requesterId === userId ? "REQUESTER" : "RECEIVER";
      if (role !== rule.actor) return { ok: false, reason: "FORBIDDEN" };
      return { ok: false, reason: "NOT_PENDING", status: existing.status };
    }

    const match = await tx.match.findUniqueOrThrow({
      where: { id: matchId },
      select: matchDetailSelect,
    });
    const otherUserId =
      rule.actor === "RECEIVER" ? match.requesterId : match.receiverId;

    // İşlem yapan tarafın bu isteğe ait bekleyen bildirimi artık yanıtlanmış sayılır.
    await tx.notification.updateMany({
      where: { matchId, userId, readAt: null },
      data: { readAt: now },
    });
    await tx.notification.create({
      data: {
        userId: otherUserId,
        actorId: userId,
        type: rule.notification,
        matchId,
      },
    });

    const conversation =
      rule.nextStatus === "ACCEPTED" ? await ensureConversationForMatch(tx, match) : null;

    return {
      ok: true,
      match: toMatchListItem(match, userId),
      otherUserId,
      conversationId: conversation?.id ?? null,
    };
  });
}

function participantFilter(
  userId: string,
  direction: MatchHistoryQuery["direction"]
): Prisma.MatchWhereInput {
  if (direction === "received") return { receiverId: userId };
  if (direction === "sent") return { requesterId: userId };
  return { OR: [{ requesterId: userId }, { receiverId: userId }] };
}

export type MatchHistoryPage = {
  items: MatchListItem[];
  nextCursor: string | null;
};

// (requesterId|receiverId, status, updatedAt DESC) indeksleri filtre + sıralamayı karşılar.
// Cursor başka kullanıcıya ait olsa bile where koşulu yalnızca katılımcı kayıtlarını döndürür.
export async function getMatchHistory(
  userId: string,
  { status, direction, cursor, limit }: MatchHistoryQuery
): Promise<MatchHistoryPage> {
  const participantWhere = participantFilter(userId, direction);

  // Cursor yalnızca görüntüleyenin kendi eşleşmesine aitse kullanılır; başka kaydın
  // kimliği sayfalama üzerinden varlık sızdırmaz.
  if (cursor) {
    const ownedCursor = await prisma.match.findFirst({
      where: { id: cursor, ...participantWhere },
      select: { id: true },
    });
    if (!ownedCursor) {
      return { items: [], nextCursor: null };
    }
  }

  const rows = await prisma.match.findMany({
    where: {
      ...participantWhere,
      ...(status ? { status } : {}),
    },
    select: matchDetailSelect,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const items = page.map((row) => toMatchListItem(row, userId));
  const points = await getDisplayPoints(items.map((item) => item.otherUser.id));

  return {
    items: points
      ? items.map((item) => ({
          ...item,
          otherUser: { ...item.otherUser, points: points.get(item.otherUser.id) },
        }))
      : items,
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export type MatchStatusCounts = Record<MatchStatus, number> & {
  total: number;
  incomingPending: number;
};

// İki groupBy de rol + status indeksinin ön ekini kullanır.
export async function getMatchStatusCounts(
  userId: string
): Promise<MatchStatusCounts> {
  const [sent, received] = await Promise.all([
    prisma.match.groupBy({
      by: ["status"],
      where: { requesterId: userId },
      _count: { _all: true },
    }),
    prisma.match.groupBy({
      by: ["status"],
      where: { receiverId: userId },
      _count: { _all: true },
    }),
  ]);

  const counts: MatchStatusCounts = {
    PENDING: 0,
    ACCEPTED: 0,
    REJECTED: 0,
    CANCELLED: 0,
    total: 0,
    incomingPending: 0,
  };
  for (const row of [...sent, ...received]) {
    counts[row.status] += row._count._all;
    counts.total += row._count._all;
  }
  counts.incomingPending =
    received.find((row) => row.status === "PENDING")?._count._all ?? 0;
  return counts;
}

export function getIncomingPendingCount(userId: string) {
  return prisma.match.count({
    where: { receiverId: userId, status: "PENDING" },
  });
}
