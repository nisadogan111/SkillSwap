import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { listConversations, openConversationForMatch } from "@/lib/messages";
import { MESSAGE_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import {
  conversationsQuerySchema,
  createConversationSchema,
} from "@/lib/validations/message";

const NO_STORE = { "Cache-Control": "private, no-store" };

// GET /api/conversations?cursor=&limit= — gelen kutusu, en son mesajlaşılan önce.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-read:${userId}`, MESSAGE_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const query = conversationsQuerySchema.safeParse(
    Object.fromEntries(searchParams.entries())
  );
  if (!query.success) return validationErrorResponse(query.error);

  try {
    const page = await listConversations(userId, query.data);
    return NextResponse.json(page, { headers: NO_STORE });
  } catch (error) {
    console.error("[GET /api/conversations] Konuşmalar okunamadı:", error);
    return errorResponse(500, "Konuşmalar yüklenemedi.");
  }
}

// POST /api/conversations { matchId } — kabul edilmiş eşleşmenin konuşmasını açar (idempotent).
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-mutate:${userId}`, MESSAGE_RATE_LIMITS.mutate);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createConversationSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await openConversationForMatch(parsed.data.matchId, userId);
    if (!result.ok) {
      if (result.reason === "NOT_FOUND") {
        return errorResponse(404, "Eşleşme bulunamadı.");
      }
      return errorResponse(
        409,
        "Mesajlaşmak için takas isteğinin kabul edilmiş olması gerekir.",
        { status: result.status }
      );
    }

    return NextResponse.json(
      { conversation: result.conversation },
      { status: result.created ? 201 : 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("[POST /api/conversations] Konuşma açılamadı:", error);
    return errorResponse(500, "Konuşma açılamadı. Lütfen tekrar deneyin.");
  }
}
