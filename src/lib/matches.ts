import type { MatchStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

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
