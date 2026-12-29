import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { isOnlineSessionsEnabled } from "@/lib/feature-flags";
import { SESSION_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { createSession, listSessions } from "@/lib/sessions";
import {
  createSessionSchema,
  sessionListQuerySchema,
} from "@/lib/validations/session";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`session-read:${userId}`, SESSION_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const query = sessionListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

  try {
    const page = await listSessions(userId, query);
    return NextResponse.json(page, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[GET /api/sessions] Oturumlar okunamadı:", error);
    return errorResponse(500, "Oturumlar yüklenemedi.");
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Oturum planlamak için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`session-create:${userId}`, SESSION_RATE_LIMITS.create);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createSessionSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  if (parsed.data.type === "ONLINE" && !isOnlineSessionsEnabled()) {
    return errorResponse(403, "Online oturumlar şu anda kapalı.");
  }

  try {
    const result = await createSession(userId, parsed.data);
    if (!result.ok) {
      if (result.reason === "MATCH_NOT_FOUND") {
        return errorResponse(404, "Kabul edilmiş eşleşme bulunamadı.");
      }
      if (result.reason === "ONLINE_DISABLED") {
        return errorResponse(403, "Online oturumlar şu anda kapalı.");
      }
      return errorResponse(400, "Geçerli bir oturum tarihi girin.");
    }

    return NextResponse.json(
      { session: result.session },
      { status: 201, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[POST /api/sessions] Oturum oluşturulamadı:", error);
    return errorResponse(500, "Oturum planlanamadı. Lütfen tekrar deneyin.");
  }
}
