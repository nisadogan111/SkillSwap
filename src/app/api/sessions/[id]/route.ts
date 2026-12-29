import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { SESSION_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import {
  applySessionAction,
  getSessionForParticipant,
  toSessionListItem,
} from "@/lib/sessions";
import { isValidId } from "@/lib/skills";
import { sessionActionSchema } from "@/lib/validations/session";

type RouteContext = { params: { id: string } };

const NOT_FOUND_MESSAGE = "Oturum bulunamadı.";

const STATUS_LABELS = {
  PLANNED: "planlandı",
  COMPLETED: "tamamlandı",
  CANCELLED: "iptal edildi",
  NO_SHOW: "gelinmedi olarak işaretlendi",
} as const;

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`session-read:${userId}`, SESSION_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  try {
    const skillSession = await getSessionForParticipant(params.id, userId);
    if (!skillSession) return errorResponse(404, NOT_FOUND_MESSAGE);

    return NextResponse.json(
      { session: toSessionListItem(skillSession, userId) },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/sessions/:id] Oturum okunamadı:", error);
    return errorResponse(500, "Oturum yüklenemedi.");
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`session-mutate:${userId}`, SESSION_RATE_LIMITS.mutate);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = sessionActionSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await applySessionAction(
      params.id,
      userId,
      parsed.data.action,
      parsed.data.noShowUserId
    );

    if (!result.ok) {
      if (result.reason === "NOT_FOUND") return errorResponse(404, NOT_FOUND_MESSAGE);
      if (result.reason === "INVALID_NO_SHOW") {
        return errorResponse(400, "Gelmedi olarak yalnızca karşı taraf işaretlenebilir.");
      }
      return errorResponse(
        409,
        // Aynı anda gelen ikinci istekte okunan durum eski kalabilir.
        result.status === "PLANNED"
          ? "Bu oturum az önce güncellendi. Sayfayı yenileyip tekrar deneyin."
          : `Bu oturum zaten ${STATUS_LABELS[result.status]}.`,
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        session: result.session,
        pointsAwarded: result.pointsAwarded ?? false,
        pairLimitReached: result.pairLimitReached ?? false,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[PATCH /api/sessions/:id] Oturum güncellenemedi:", error);
    return errorResponse(500, "İşlem tamamlanamadı. Lütfen tekrar deneyin.");
  }
}
