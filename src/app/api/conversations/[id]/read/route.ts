import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { assertSameOrigin, errorResponse, rateLimitResponse } from "@/lib/api";
import { getUnreadMessageCount, markConversationRead } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { MESSAGE_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Konuşma bulunamadı.";

// POST /api/conversations/:id/read — gelen mesajları ve konuşma bildirimini okundu işaretler.
export async function POST(request: Request, { params }: RouteContext) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-mutate:${userId}`, MESSAGE_RATE_LIMITS.mutate);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  try {
    const result = await markConversationRead(params.id, userId);
    if (!result) return errorResponse(404, NOT_FOUND_MESSAGE);

    const [unreadMessageCount, unreadNotificationCount] = await Promise.all([
      getUnreadMessageCount(userId),
      getUnreadNotificationCount(userId),
    ]);
    return NextResponse.json(
      { updated: result.updated, unreadMessageCount, unreadNotificationCount },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[POST /api/conversations/:id/read] Okundu işaretlenemedi:", error);
    return errorResponse(500, "Mesajlar okundu olarak işaretlenemedi.");
  }
}
