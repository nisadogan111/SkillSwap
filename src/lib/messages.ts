import { Prisma, type MatchStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { encodeCursor, type KeysetCursor } from "@/lib/pagination";
import type { ConversationsQuery, MessagesQuery } from "@/lib/validations/message";

const MESSAGE_PREVIEW_LENGTH = 120;

// Konuşma çifti her zaman userAId < userBId sırasıyla saklanır (veritabanında CHECK kısıtı).
export function conversationPair(firstUserId: string, secondUserId: string) {
  return firstUserId < secondUserId
    ? { userAId: firstUserId, userBId: secondUserId }
    : { userAId: secondUserId, userBId: firstUserId };
}

// Tüm konuşma sorgularındaki yetki koşulu: yalnızca iki taraf erişebilir.
function participantWhere(userId: string): Prisma.ConversationWhereInput {
  return { OR: [{ userAId: userId }, { userBId: userId }] };
}

const userSelect = { id: true, name: true, avatarUrl: true } satisfies Prisma.UserSelect;

const conversationSelect = {
  id: true,
  matchId: true,
  userAId: true,
  lastMessageAt: true,
  userA: { select: userSelect },
  userB: { select: userSelect },
  match: { select: { status: true } },
  lastMessage: {
    select: { id: true, senderId: true, content: true, createdAt: true },
  },
} satisfies Prisma.ConversationSelect;

type ConversationRow = Prisma.ConversationGetPayload<{ select: typeof conversationSelect }>;

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.MessageSelect;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

export type ConversationItem = {
  id: string;
  matchId: string | null;
  matchStatus: MatchStatus | null;
  // Eşleşme ACCEPTED değilse konuşma salt okunurdur.
  canSend: boolean;
  otherUser: { id: string; name: string; avatarUrl: string | null };
  lastMessageAt: string;
  lastMessage: {
    id: string;
    preview: string;
    isMine: boolean;
    createdAt: string;
  } | null;
  unreadCount: number;
};

export type MessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isMine: boolean;
  readAt: string | null;
  createdAt: string;
};

export type ConversationsPage = {
  items: ConversationItem[];
  nextCursor: string | null;
  unreadCount: number;
};

// items her zaman eskiden yeniye sıralıdır (sohbet ekranındaki gösterim sırası).
// nextCursor: daha eski sayfa için ?cursor= · newestCursor: yeni mesaj yoklaması için ?after=
// peerReadUntil: karşı tarafın okuduğu en yeni (izleyiciye ait) mesajın zamanı. Okuma toplu
// yapıldığı için bu zamana kadar gönderilen tüm mesajlar okunmuştur.
export type MessagesPage = {
  items: MessageItem[];
  nextCursor: string | null;
  newestCursor: string | null;
  peerReadUntil: string | null;
};

function toConversationItem(
  row: ConversationRow,
  viewerId: string,
  unreadCount: number
): ConversationItem {
  const matchStatus = row.match?.status ?? null;
  return {
    id: row.id,
    matchId: row.matchId,
    matchStatus,
    canSend: matchStatus === "ACCEPTED",
    otherUser: row.userAId === viewerId ? row.userB : row.userA,
    lastMessageAt: row.lastMessageAt.toISOString(),
    lastMessage: row.lastMessage
      ? {
          id: row.lastMessage.id,
          preview: row.lastMessage.content.slice(0, MESSAGE_PREVIEW_LENGTH),
          isMine: row.lastMessage.senderId === viewerId,
          createdAt: row.lastMessage.createdAt.toISOString(),
        }
      : null,
    unreadCount,
  };
}

function toMessageItem(row: MessageRow, viewerId: string): MessageItem {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    content: row.content,
    isMine: row.senderId === viewerId,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function messageCursor(row: MessageRow) {
  return encodeCursor({ at: row.createdAt, id: row.id });
}

async function getUnreadCountsByConversation(
  conversationIds: string[],
  viewerId: string
): Promise<Map<string, number>> {
  if (conversationIds.length === 0) return new Map();
  const rows = await prisma.message.groupBy({
    by: ["conversationId"],
    where: {
      conversationId: { in: conversationIds },
      senderId: { not: viewerId },
      readAt: null,
    },
    _count: { _all: true },
  });
  return new Map(rows.map((row) => [row.conversationId, row._count._all]));
}

// Tüm konuşmalardaki okunmamış gelen mesaj sayısı (gelen kutusu rozeti).
export function getUnreadMessageCount(userId: string) {
  return prisma.message.count({
    where: {
      readAt: null,
      senderId: { not: userId },
      conversation: participantWhere(userId),
    },
  });
}

// Gelen kutusu: en son mesajlaşılan önce. (lastMessageAt DESC, id DESC) keyset'i
// Conversation_user{A,B}Id_lastMessageAt_id_idx indekslerinden okunur.
export async function listConversations(
  userId: string,
  { cursor, limit }: ConversationsQuery
): Promise<ConversationsPage> {
  const [rows, unreadCount] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        AND: [
          participantWhere(userId),
          cursor
            ? {
                OR: [
                  { lastMessageAt: { lt: cursor.at } },
                  { lastMessageAt: cursor.at, id: { lt: cursor.id } },
                ],
              }
            : {},
        ],
      },
      select: conversationSelect,
      orderBy: [{ lastMessageAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    }),
    getUnreadMessageCount(userId),
  ]);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const unreadByConversation = await getUnreadCountsByConversation(
    page.map((row) => row.id),
    userId
  );
  const last = page[page.length - 1];

  return {
    items: page.map((row) =>
      toConversationItem(row, userId, unreadByConversation.get(row.id) ?? 0)
    ),
    nextCursor: hasMore ? encodeCursor({ at: last.lastMessageAt, id: last.id }) : null,
    unreadCount,
  };
}

export async function getConversationForParticipant(
  conversationId: string,
  userId: string
): Promise<ConversationItem | null> {
  const row = await prisma.conversation.findFirst({
    where: { id: conversationId, ...participantWhere(userId) },
    select: conversationSelect,
  });
  if (!row) return null;
  const unread = await getUnreadCountsByConversation([row.id], userId);
  return toConversationItem(row, userId, unread.get(row.id) ?? 0);
}

// Eşleşme kabul edildiğinde (aynı transaction içinde) çağrılır. Çift daha önce başka bir
// eşleşmeyle konuştuysa aynı konuşma yeni eşleşmeye bağlanır; geçmiş korunur.
export function ensureConversationForMatch(
  tx: Prisma.TransactionClient,
  match: { id: string; requesterId: string; receiverId: string }
) {
  const pair = conversationPair(match.requesterId, match.receiverId);
  return tx.conversation.upsert({
    where: { userAId_userBId: pair },
    update: { matchId: match.id },
    create: { ...pair, matchId: match.id },
    select: { id: true },
  });
}

export type OpenConversationResult =
  | { ok: true; conversation: ConversationItem; created: boolean }
  | { ok: false; reason: "NOT_FOUND" }
  | { ok: false; reason: "NOT_ACCEPTED"; status: MatchStatus };

// Idempotent: kabul edilmiş eşleşmenin konuşmasını döndürür, yoksa oluşturur.
export async function openConversationForMatch(
  matchId: string,
  userId: string
): Promise<OpenConversationResult> {
  const match = await prisma.match.findFirst({
    where: { id: matchId, OR: [{ requesterId: userId }, { receiverId: userId }] },
    select: { id: true, requesterId: true, receiverId: true, status: true },
  });
  if (!match) return { ok: false, reason: "NOT_FOUND" };
  if (match.status !== "ACCEPTED") {
    return { ok: false, reason: "NOT_ACCEPTED", status: match.status };
  }

  const pair = conversationPair(match.requesterId, match.receiverId);
  const existing = await prisma.conversation.findUnique({
    where: { userAId_userBId: pair },
    select: { id: true, matchId: true },
  });

  let conversationId: string;
  let created = false;
  if (existing) {
    conversationId = existing.id;
    if (existing.matchId !== match.id) {
      await prisma.conversation.update({
        where: { id: existing.id },
        data: { matchId: match.id },
      });
    }
  } else {
    try {
      ({ id: conversationId } = await prisma.conversation.create({
        data: { ...pair, matchId: match.id },
        select: { id: true },
      }));
      created = true;
    } catch (error) {
      // Aynı anda gelen iki istekten diğeri konuşmayı oluşturmuş olabilir.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        ({ id: conversationId } = await prisma.conversation.findUniqueOrThrow({
          where: { userAId_userBId: pair },
          select: { id: true },
        }));
      } else {
        throw error;
      }
    }
  }

  const conversation = await getConversationForParticipant(conversationId, userId);
  if (!conversation) return { ok: false, reason: "NOT_FOUND" };
  return { ok: true, conversation, created };
}

// Message_conversationId_createdAt_id_idx üzerinde iki yönlü keyset:
// - varsayılan / cursor: en yeniden eskiye `limit` mesaj (DESC tarama, sonra ters çevrilir)
// - after: cursor'dan sonraki en fazla `limit` yeni mesaj (ASC tarama)
// Cursor başka bir konuşmaya ait olsa bile conversationId koşulu yalnızca bu konuşmayı döndürür.
export async function listMessages(
  conversationId: string,
  userId: string,
  { cursor, after, limit }: MessagesQuery
): Promise<MessagesPage | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, ...participantWhere(userId) },
    select: { id: true },
  });
  if (!conversation) return null;

  if (after) {
    const [rows, peerReadUntil] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId, ...newerThan(after) },
        select: messageSelect,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: limit,
      }),
      getPeerReadUntil(conversationId, userId),
    ]);
    const newest = rows[rows.length - 1];
    return {
      items: rows.map((row) => toMessageItem(row, userId)),
      nextCursor: null,
      newestCursor: newest ? messageCursor(newest) : encodeCursor(after),
      peerReadUntil,
    };
  }

  const [rows, peerReadUntil] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId, ...(cursor ? olderThan(cursor) : {}) },
      select: messageSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    }),
    getPeerReadUntil(conversationId, userId),
  ]);

  const hasMore = rows.length > limit;
  const page = (hasMore ? rows.slice(0, limit) : rows).reverse();

  return {
    items: page.map((row) => toMessageItem(row, userId)),
    nextCursor: hasMore ? messageCursor(page[0]) : null,
    newestCursor: page.length > 0 ? messageCursor(page[page.length - 1]) : null,
    peerReadUntil,
  };
}

// Message_conversationId_createdAt_id_idx üzerinde geriye doğru tarama; ilk eşleşmede durur.
async function getPeerReadUntil(conversationId: string, userId: string) {
  const row = await prisma.message.findFirst({
    where: { conversationId, senderId: userId, readAt: { not: null } },
    select: { createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return row?.createdAt.toISOString() ?? null;
}

function olderThan(cursor: KeysetCursor): Prisma.MessageWhereInput {
  return {
    OR: [
      { createdAt: { lt: cursor.at } },
      { createdAt: cursor.at, id: { lt: cursor.id } },
    ],
  };
}

function newerThan(cursor: KeysetCursor): Prisma.MessageWhereInput {
  return {
    OR: [
      { createdAt: { gt: cursor.at } },
      { createdAt: cursor.at, id: { gt: cursor.id } },
    ],
  };
}

export type SendMessageResult =
  | { ok: true; message: MessageItem; recipientId: string }
  | { ok: false; reason: "NOT_FOUND" }
  | { ok: false; reason: "CLOSED" };

export async function sendMessage(
  conversationId: string,
  senderId: string,
  content: string
): Promise<SendMessageResult> {
  return prisma.$transaction(async (tx) => {
    const conversation = await tx.conversation.findFirst({
      where: { id: conversationId, ...participantWhere(senderId) },
      select: { userAId: true, userBId: true, match: { select: { status: true } } },
    });
    if (!conversation) return { ok: false, reason: "NOT_FOUND" };
    if (conversation.match?.status !== "ACCEPTED") return { ok: false, reason: "CLOSED" };

    const recipientId =
      conversation.userAId === senderId ? conversation.userBId : conversation.userAId;

    const message = await tx.message.create({
      data: { conversationId, senderId, content },
      select: messageSelect,
    });

    // Eşzamanlı gönderimlerde lastMessage geriye gitmesin diye koşullu güncellenir.
    await tx.conversation.updateMany({
      where: { id: conversationId, lastMessageAt: { lte: message.createdAt } },
      data: { lastMessageId: message.id, lastMessageAt: message.createdAt },
    });

    // Konuşma başına tek okunmamış NEW_MESSAGE bildirimi: varsa öne alınır, yoksa oluşturulur.
    const { count } = await tx.notification.updateMany({
      where: { userId: recipientId, conversationId, type: "NEW_MESSAGE", readAt: null },
      data: { actorId: senderId, createdAt: message.createdAt },
    });
    if (count === 0) {
      await tx.notification.create({
        data: {
          userId: recipientId,
          actorId: senderId,
          type: "NEW_MESSAGE",
          conversationId,
        },
      });
    }

    return { ok: true, message: toMessageItem(message, senderId), recipientId };
  });
}

// Karşı taraftan gelen okunmamış mesajları ve bu konuşmanın bildirimini okundu işaretler.
export async function markConversationRead(
  conversationId: string,
  userId: string
): Promise<{ updated: number } | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, ...participantWhere(userId) },
    select: { id: true },
  });
  if (!conversation) return null;

  const now = new Date();
  const [messages] = await prisma.$transaction([
    prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: now },
    }),
    prisma.notification.updateMany({
      where: { conversationId, userId, readAt: null },
      data: { readAt: now },
    }),
  ]);
  return { updated: messages.count };
}
