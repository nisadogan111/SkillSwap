import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse } from "@/lib/api";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { NOTIFICATION_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";

// Bildirim zilinin periyodik olarak sorguladığı hafif uç nokta (tek COUNT sorgusu).
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`notification-read:${userId}`, NOTIFICATION_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    const unreadCount = await getUnreadNotificationCount(userId);
    return NextResponse.json(
      { unreadCount },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/notifications/unread-count] Sayaç okunamadı:", error);
    return errorResponse(500, "Bildirim sayısı alınamadı.");
  }
}
