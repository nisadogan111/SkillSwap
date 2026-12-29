import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse } from "@/lib/api";
import { isPointsEnabled } from "@/lib/feature-flags";
import { getPointsHistory } from "@/lib/points";
import { POINTS_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { pointsHistoryQuerySchema } from "@/lib/validations/points";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  if (!isPointsEnabled()) {
    return errorResponse(404, "Puan sistemi kapalı.");
  }

  const userId = session.user.id;
  const limit = await consumeRateLimit(`points-read:${userId}`, POINTS_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const query = pointsHistoryQuerySchema.parse(Object.fromEntries(searchParams.entries()));

  try {
    const page = await getPointsHistory(userId, query);
    return NextResponse.json(page, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[GET /api/points] Puan geçmişi okunamadı:", error);
    return errorResponse(500, "Puan geçmişi yüklenemedi.");
  }
}
