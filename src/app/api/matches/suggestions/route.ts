import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  validationErrorResponse,
} from "@/lib/api";
import { getMatchSuggestions } from "@/lib/match-algorithm";
import { MATCH_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { matchSuggestionsQuerySchema } from "@/lib/validations/match";

export const dynamic = "force-dynamic";

// userId istemciden alınmaz; öneriler her zaman oturumdaki kullanıcı için hesaplanır.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Eşleşme önerilerini görmek için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`match-read:${userId}`, MATCH_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const parsed = matchSuggestionsQuerySchema.safeParse({
    limit: searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await getMatchSuggestions(userId, parsed.data.limit);
    return NextResponse.json(result, {
      // Kişiye özel yanıt: paylaşımlı (CDN/proxy) önbelleklere girmemeli.
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[GET /api/matches/suggestions] Öneriler hesaplanamadı:", error);
    return errorResponse(500, "Eşleşme önerileri yüklenemedi.");
  }
}
