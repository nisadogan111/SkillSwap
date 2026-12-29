import type { Prisma, SessionStatus, SessionType } from "@prisma/client";

import { isOnlineSessionsEnabled, isPointsEnabled } from "@/lib/feature-flags";
import {
  applyNoShowPoints,
  awardSessionCompletedPoints,
  refundSessionPoints,
} from "@/lib/points";
import { prisma } from "@/lib/prisma";
import type {
  CreateSessionInput,
  SessionAction,
  SessionListQuery,
} from "@/lib/validations/session";

const sessionUserSelect = {
  id: true,
  name: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

export const sessionDetailSelect = {
  id: true,
  matchId: true,
  hostId: true,
  guestId: true,
  type: true,
  meetingLink: true,
  scheduledAt: true,
  status: true,
  notes: true,
  completedAt: true,
  cancelledAt: true,
  noShowAt: true,
  noShowUserId: true,
  createdAt: true,
  updatedAt: true,
  host: { select: sessionUserSelect },
  guest: { select: sessionUserSelect },
} satisfies Prisma.SkillSessionSelect;

export type SessionDetailDto = Prisma.SkillSessionGetPayload<{
  select: typeof sessionDetailSelect;
}>;

export type SessionListItem = {
  id: string;
  matchId: string;
  type: SessionType;
  meetingLink: string | null;
  scheduledAt: string;
  status: SessionStatus;
  notes: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  noShowAt: string | null;
  noShowUserId: string | null;
  createdAt: string;
  otherUser: { id: string; name: string; avatarUrl: string | null };
  viewerRole: "HOST" | "GUEST";
};

export function toSessionListItem(
  session: SessionDetailDto,
  viewerId: string
): SessionListItem {
  const viewerRole = session.hostId === viewerId ? "HOST" : "GUEST";
  return {
    id: session.id,
    matchId: session.matchId,
    type: session.type,
    meetingLink: session.meetingLink,
    scheduledAt: session.scheduledAt.toISOString(),
    status: session.status,
    notes: session.notes,
    completedAt: session.completedAt?.toISOString() ?? null,
    cancelledAt: session.cancelledAt?.toISOString() ?? null,
    noShowAt: session.noShowAt?.toISOString() ?? null,
    noShowUserId: session.noShowUserId,
    createdAt: session.createdAt.toISOString(),
    otherUser: viewerRole === "HOST" ? session.guest : session.host,
    viewerRole,
  };
}

function participantWhere(userId: string): Prisma.SkillSessionWhereInput {
  return { OR: [{ hostId: userId }, { guestId: userId }] };
}

export async function getSessionForParticipant(
  sessionId: string,
  userId: string
): Promise<SessionDetailDto | null> {
  return prisma.skillSession.findFirst({
    where: { id: sessionId, ...participantWhere(userId) },
    select: sessionDetailSelect,
  });
}

export type SessionListPage = {
  items: SessionListItem[];
  nextCursor: string | null;
};

export async function listSessions(
  userId: string,
  { status, cursor, limit }: SessionListQuery
): Promise<SessionListPage> {
  if (cursor) {
    const owned = await prisma.skillSession.findFirst({
      where: { id: cursor, ...participantWhere(userId) },
      select: { id: true },
    });
    if (!owned) return { items: [], nextCursor: null };
  }

  const rows = await prisma.skillSession.findMany({
    where: {
      ...participantWhere(userId),
      ...(status ? { status } : {}),
    },
    select: sessionDetailSelect,
    orderBy: [{ scheduledAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  return {
    items: page.map((row) => toSessionListItem(row, userId)),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export async function listAcceptedMatchesForSessions(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    select: {
      id: true,
      requesterId: true,
      receiverId: true,
      requester: { select: sessionUserSelect },
      receiver: { select: sessionUserSelect },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return matches.map((match) => ({
    id: match.id,
    otherUser: match.requesterId === userId ? match.receiver : match.requester,
  }));
}

export type CreateSessionResult =
  | { ok: true; session: SessionListItem }
  | { ok: false; reason: "MATCH_NOT_FOUND" }
  | { ok: false; reason: "ONLINE_DISABLED" }
  | { ok: false; reason: "INVALID_TIME" };

export async function createSession(
  userId: string,
  input: CreateSessionInput
): Promise<CreateSessionResult> {
  if (input.type === "ONLINE" && !isOnlineSessionsEnabled()) {
    return { ok: false, reason: "ONLINE_DISABLED" };
  }

  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    return { ok: false, reason: "INVALID_TIME" };
  }

  const match = await prisma.match.findFirst({
    where: {
      id: input.matchId,
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    select: { id: true, requesterId: true, receiverId: true },
  });
  if (!match) return { ok: false, reason: "MATCH_NOT_FOUND" };

  const guestId = match.requesterId === userId ? match.receiverId : match.requesterId;
  const created = await prisma.skillSession.create({
    data: {
      matchId: match.id,
      hostId: userId,
      guestId,
      type: input.type,
      meetingLink: input.type === "ONLINE" ? input.meetingLink : null,
      scheduledAt,
      notes: input.notes,
      status: "PLANNED",
    },
    select: sessionDetailSelect,
  });

  return { ok: true, session: toSessionListItem(created, userId) };
}

export type SessionActionResult =
  | { ok: true; session: SessionListItem; pointsAwarded?: boolean; pairLimitReached?: boolean }
  | { ok: false; reason: "NOT_FOUND" }
  | { ok: false; reason: "NOT_PLANNED"; status: SessionStatus }
  | { ok: false; reason: "INVALID_NO_SHOW" };

export async function applySessionAction(
  sessionId: string,
  userId: string,
  action: SessionAction,
  noShowUserId?: string
): Promise<SessionActionResult> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.skillSession.findFirst({
      where: { id: sessionId, ...participantWhere(userId) },
      select: sessionDetailSelect,
    });
    if (!existing) return { ok: false, reason: "NOT_FOUND" };

    if (action === "CANCEL" && existing.status === "COMPLETED" && isPointsEnabled()) {
      const now = new Date();
      const { count } = await tx.skillSession.updateMany({
        where: { id: sessionId, status: "COMPLETED" },
        data: { status: "CANCELLED", cancelledAt: now, updatedAt: now },
      });
      if (count === 0) {
        return { ok: false, reason: "NOT_PLANNED", status: existing.status };
      }
      await refundSessionPoints(tx, sessionId);
      const updated = await tx.skillSession.findUniqueOrThrow({
        where: { id: sessionId },
        select: sessionDetailSelect,
      });
      return { ok: true, session: toSessionListItem(updated, userId) };
    }

    if (existing.status !== "PLANNED") {
      return { ok: false, reason: "NOT_PLANNED", status: existing.status };
    }

    const now = new Date();

    if (action === "COMPLETE") {
      const { count } = await tx.skillSession.updateMany({
        where: { id: sessionId, status: "PLANNED" },
        data: { status: "COMPLETED", completedAt: now, updatedAt: now },
      });
      if (count === 0) {
        return { ok: false, reason: "NOT_PLANNED", status: existing.status };
      }
      const award = await awardSessionCompletedPoints(tx, existing);
      const updated = await tx.skillSession.findUniqueOrThrow({
        where: { id: sessionId },
        select: sessionDetailSelect,
      });
      return {
        ok: true,
        session: toSessionListItem(updated, userId),
        pointsAwarded: award.awarded,
        pairLimitReached: award.skippedReason === "PAIR_LIMIT",
      };
    }

    if (action === "CANCEL") {
      const { count } = await tx.skillSession.updateMany({
        where: { id: sessionId, status: "PLANNED" },
        data: { status: "CANCELLED", cancelledAt: now, updatedAt: now },
      });
      if (count === 0) {
        return { ok: false, reason: "NOT_PLANNED", status: existing.status };
      }
      const updated = await tx.skillSession.findUniqueOrThrow({
        where: { id: sessionId },
        select: sessionDetailSelect,
      });
      return { ok: true, session: toSessionListItem(updated, userId) };
    }

    const absentId =
      noShowUserId ??
      (existing.hostId === userId ? existing.guestId : existing.hostId);
    if (absentId !== existing.hostId && absentId !== existing.guestId) {
      return { ok: false, reason: "INVALID_NO_SHOW" };
    }
    if (absentId === userId) {
      return { ok: false, reason: "INVALID_NO_SHOW" };
    }

    const { count } = await tx.skillSession.updateMany({
      where: { id: sessionId, status: "PLANNED" },
      data: {
        status: "NO_SHOW",
        noShowAt: now,
        noShowUserId: absentId,
        updatedAt: now,
      },
    });
    if (count === 0) {
      return { ok: false, reason: "NOT_PLANNED", status: existing.status };
    }
    await applyNoShowPoints(tx, existing, absentId);
    const updated = await tx.skillSession.findUniqueOrThrow({
      where: { id: sessionId },
      select: sessionDetailSelect,
    });
    return { ok: true, session: toSessionListItem(updated, userId) };
  }, { maxWait: 10_000, timeout: 15_000 });
}
