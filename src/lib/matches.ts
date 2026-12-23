import type { MatchStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const matchSummarySelect = {
  id: true,
  requesterId: true,
  receiverId: true,
  status: true,
  note: true,
  createdAt: true,
} satisfies Prisma.MatchSelect;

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
