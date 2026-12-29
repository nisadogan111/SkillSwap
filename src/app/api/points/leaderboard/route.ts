import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse, validationErrorResponse } from "@/lib/api";
import { isPointsEnabled } from "@/lib/feature-flags";
import { getPointsLeaderboard } from "@/lib/points";
import { POINTS_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { leaderboardQuerySchema } from "@/lib/validations/points";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  if (!isPointsEnabled()) {
    return errorResponse(404, "Puan sistemi kapalı.");
  }

  const limit = await consumeRateLimit(
    `points-leaderboard:${session.user.id}`,
    POINTS_RATE_LIMITS.read
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const parsed = leaderboardQuerySchema.safeParse({
    limit: searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const items = await getPointsLeaderboard(parsed.data.limit);
    return NextResponse.json(
      { items },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/points/leaderboard] Puan sıralaması okunamadı:", error);
    return errorResponse(500, "Puan sıralaması yüklenemedi.");
  }
}
