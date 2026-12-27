import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { invalidateMatchSuggestions } from "@/lib/match-algorithm";
import { getMatchForParticipant, respondToMatch } from "@/lib/matches";
import { MATCH_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";
import { matchActionSchema, type MatchAction } from "@/lib/validations/match";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Eşleşme bulunamadı.";

const FORBIDDEN_MESSAGES: Record<MatchAction, string> = {
  ACCEPT: "Bu isteği yalnızca isteği alan kişi kabul edebilir.",
  REJECT: "Bu isteği yalnızca isteği alan kişi reddedebilir.",
  CANCEL: "Bu isteği yalnızca gönderen kişi geri çekebilir.",
};

const STATUS_LABELS = {
  PENDING: "beklemede",
  ACCEPTED: "kabul edilmiş",
  REJECTED: "reddedilmiş",
  CANCELLED: "iptal edilmiş",
} as const;

// Eşleşmeyi yalnızca iki taraf görebilir; üçüncü kişilere 403 yerine 404 dönülür.
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`match-read:${userId}`, MATCH_RATE_LIMITS.read);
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

// Faz 12: ACCEPT / REJECT yalnızca alıcı, CANCEL yalnızca gönderen; hepsi sadece PENDING iken.
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`match-respond:${userId}`, MATCH_RATE_LIMITS.respond);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = matchActionSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);
  const { action } = parsed.data;

  try {
    const result = await respondToMatch(params.id, userId, action);

    if (!result.ok) {
      if (result.reason === "NOT_FOUND") {
        return errorResponse(404, NOT_FOUND_MESSAGE);
      }
      if (result.reason === "FORBIDDEN") {
        return errorResponse(403, FORBIDDEN_MESSAGES[action]);
      }
      return errorResponse(
        409,
        `Bu istek zaten ${STATUS_LABELS[result.status]}; yalnızca bekleyen istekler yanıtlanabilir.`,
        { status: result.status }
      );
    }

    // Reddedilen/iptal edilen kişiler tekrar önerilebilir; kabul edilenler öneriden çıkar.
    invalidateMatchSuggestions(userId, result.otherUserId);

    return NextResponse.json(
      { match: result.match, conversationId: result.conversationId },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[PATCH /api/matches/:id] Eşleşme güncellenemedi:", error);
    return errorResponse(500, "İşlem tamamlanamadı. Lütfen tekrar deneyin.");
  }
}
