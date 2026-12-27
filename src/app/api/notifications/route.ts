import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import {
  getUnreadNotificationCount,
  listNotifications,
  markNotificationsRead,
} from "@/lib/notifications";
import { NOTIFICATION_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import {
  markNotificationsReadSchema,
  notificationsQuerySchema,
} from "@/lib/validations/notification";

const NO_STORE = { "Cache-Control": "private, no-store" };

// GET /api/notifications?cursor=&limit= — en yeni önce, okunmamış sayısıyla birlikte.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`notification-read:${userId}`, NOTIFICATION_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const query = notificationsQuerySchema.parse(
    Object.fromEntries(searchParams.entries())
  );

  try {
    const page = await listNotifications(userId, query);
    return NextResponse.json(page, { headers: NO_STORE });
  } catch (error) {
    console.error("[GET /api/notifications] Bildirimler okunamadı:", error);
    return errorResponse(500, "Bildirimler yüklenemedi.");
  }
}

// PATCH /api/notifications — { ids: string[] } veya { all: true } ile okundu işaretler.
export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(
    `notification-mutate:${userId}`,
    NOTIFICATION_RATE_LIMITS.mutate
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = markNotificationsReadSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const ids = "ids" in parsed.data ? parsed.data.ids : undefined;
    const updated = await markNotificationsRead(userId, ids);
    const unreadCount = await getUnreadNotificationCount(userId);
    return NextResponse.json({ updated, unreadCount }, { headers: NO_STORE });
  } catch (error) {
    console.error("[PATCH /api/notifications] Bildirimler güncellenemedi:", error);
    return errorResponse(500, "Bildirimler güncellenemedi.");
  }
}
