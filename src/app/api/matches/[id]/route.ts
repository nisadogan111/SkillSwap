import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse } from "@/lib/api";
import { getMatchForParticipant } from "@/lib/matches";
import { MATCH_RATE_LIMITS, rateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Eşleşme bulunamadı.";

// Eşleşmeyi yalnızca iki taraf görebilir; üçüncü kişilere 403 yerine 404 dönülür.
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = rateLimit(`match-read:${userId}`, MATCH_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  try {
    const match = await getMatchForParticipant(params.id, userId);
    if (!match) return errorResponse(404, NOT_FOUND_MESSAGE);

    return NextResponse.json(
      {
        match: {
          ...match,
          viewerRole: match.requesterId === userId ? "REQUESTER" : "RECEIVER",
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/matches/:id] Eşleşme okunamadı:", error);
    return errorResponse(500, "Eşleşme yüklenemedi.");
  }
}
