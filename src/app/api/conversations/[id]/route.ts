import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse } from "@/lib/api";
import { getConversationForParticipant } from "@/lib/messages";
import { MESSAGE_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Konuşma bulunamadı.";

// Konuşmayı yalnızca iki taraf görebilir; üçüncü kişilere varlığı sızdırılmadan 404 dönülür.
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-read:${userId}`, MESSAGE_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  try {
    const conversation = await getConversationForParticipant(params.id, userId);
    if (!conversation) return errorResponse(404, NOT_FOUND_MESSAGE);

    return NextResponse.json(
      { conversation },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/conversations/:id] Konuşma okunamadı:", error);
    return errorResponse(500, "Konuşma yüklenemedi.");
  }
}
