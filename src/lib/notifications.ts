import type { MatchStatus, NotificationType, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const notificationSelect = {
  id: true,
  type: true,
  readAt: true,
  createdAt: true,
  matchId: true,
  conversationId: true,
  actor: { select: { id: true, name: true, avatarUrl: true } },
  match: { select: { status: true } },
} satisfies Prisma.NotificationSelect;

export type NotificationItem = {
  id: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  matchId: string | null;
  conversationId: string | null;
  // Bildirim anından sonra durum değişmiş olabilir (ör. istek sonradan kabul edildi).
  matchStatus: MatchStatus | null;
  actor: { id: string; name: string; avatarUrl: string | null } | null;
};

export type NotificationsPage = {
  items: NotificationItem[];
  nextCursor: string | null;
  unreadCount: number;
};

// Notification_userId_createdAt_idx üzerinden en yeni önce okunur.
export async function listNotifications(
  userId: string,
  { cursor, limit }: { cursor?: string; limit: number }
): Promise<NotificationsPage> {
  if (cursor) {
    const ownedCursor = await prisma.notification.findFirst({
      where: { id: cursor, userId },
      select: { id: true },
    });
    if (!ownedCursor) {
      return {
        items: [],
        nextCursor: null,
        unreadCount: await getUnreadNotificationCount(userId),
      };
    }
  }

  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      select: notificationSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    }),
    getUnreadNotificationCount(userId),
  ]);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: page.map((row) => ({
      id: row.id,
      type: row.type,
      isRead: row.readAt !== null,
      createdAt: row.createdAt.toISOString(),
      matchId: row.matchId,
      conversationId: row.conversationId,
      matchStatus: row.match?.status ?? null,
      actor: row.actor,
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
    unreadCount,
  };
}

// Notification_userId_readAt_idx: okunmamışlar (readAt IS NULL) indeks taramasıyla sayılır.
export function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

// userId koşulu yetki kontrolüdür: başkasının bildirim id'leri sessizce yok sayılır.
export async function markNotificationsRead(
  userId: string,
  ids?: string[]
): Promise<number> {
  const { count } = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
      ...(ids ? { id: { in: ids } } : {}),
    },
    data: { readAt: new Date() },
  });
  return count;
}
