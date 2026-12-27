import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { listMessages, sendMessage } from "@/lib/messages";
import { MESSAGE_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";
import { messagesQuerySchema, sendMessageSchema } from "@/lib/validations/message";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Konuşma bulunamadı.";
const NO_STORE = { "Cache-Control": "private, no-store" };

// GET /api/conversations/:id/messages
//   ?limit=            → en yeni `limit` mesaj
//   ?cursor=<next>     → daha eski sayfa (yanıttaki nextCursor)
//   ?after=<newest>    → bu mesajdan sonra gelen yeni mesajlar (yanıttaki newestCursor)
export async function GET(request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-read:${userId}`, MESSAGE_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  const { searchParams } = new URL(request.url);
  const query = messagesQuerySchema.safeParse(
    Object.fromEntries(searchParams.entries())
  );
  if (!query.success) return validationErrorResponse(query.error);

  try {
    const page = await listMessages(params.id, userId, query.data);
    if (!page) return errorResponse(404, NOT_FOUND_MESSAGE);
    return NextResponse.json(page, { headers: NO_STORE });
  } catch (error) {
    console.error("[GET /api/conversations/:id/messages] Mesajlar okunamadı:", error);
    return errorResponse(500, "Mesajlar yüklenemedi.");
  }
}

// POST /api/conversations/:id/messages { content } — içerik sunucuda temizlenip kaydedilir.
export async function POST(request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Mesaj göndermek için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`message-send:${userId}`, MESSAGE_RATE_LIMITS.send);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = sendMessageSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await sendMessage(params.id, userId, parsed.data.content);
    if (!result.ok) {
      if (result.reason === "NOT_FOUND") {
        return errorResponse(404, NOT_FOUND_MESSAGE);
      }
      return errorResponse(
        403,
        "Bu konuşma salt okunur; yalnızca kabul edilmiş eşleşmelerde mesaj gönderilebilir."
      );
    }

    return NextResponse.json(
      { message: result.message },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    console.error("[POST /api/conversations/:id/messages] Mesaj gönderilemedi:", error);
    return errorResponse(500, "Mesaj gönderilemedi. Lütfen tekrar deneyin.");
  }
}
