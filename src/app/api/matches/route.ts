import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import {
  getMutualSkillsBetween,
  invalidateMatchSuggestions,
} from "@/lib/match-algorithm";
import { getMatchHistory, matchSummarySelect } from "@/lib/matches";
import { prisma } from "@/lib/prisma";
import { MATCH_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";
import {
  createMatchSchema,
  matchHistoryQuerySchema,
} from "@/lib/validations/match";

// Reddedilen istek bu süre dolmadan aynı kişiye tekrar gönderilemez (bildirim spam'i önlenir).
const REJECTION_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

// Faz 12: Eşleşme geçmişi — ?status=&direction=all|received|sent&cursor=&limit=
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`match-read:${userId}`, MATCH_RATE_LIMITS.read);
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const query = matchHistoryQuerySchema.parse(
    Object.fromEntries(searchParams.entries())
  );

  try {
    const page = await getMatchHistory(userId, query);
    return NextResponse.json(page, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[GET /api/matches] Eşleşme geçmişi okunamadı:", error);
    return errorResponse(500, "Eşleşme geçmişi yüklenemedi.");
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Takas isteği göndermek için giriş yapmalısınız.");
  }

  const requesterId = session.user.id;
  const limit = await consumeRateLimit(`match-create:${requesterId}`, MATCH_RATE_LIMITS.create);
  if (!limit.success) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createMatchSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const { receiverId, note } = parsed.data;

  if (!isValidId(receiverId)) {
    return errorResponse(404, "Kullanıcı bulunamadı.");
  }

  if (receiverId === requesterId) {
    return errorResponse(400, "Kendi kendine takas isteği gönderemezsin.");
  }

  try {
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });
    if (!receiver) {
      return errorResponse(404, "Takas isteği gönderilecek kullanıcı bulunamadı.");
    }

    // İki kullanıcı arasındaki mevcut kayıtları kontrol et (her iki yönde).
    const existingMatches = await prisma.match.findMany({
      where: {
        OR: [
          { requesterId, receiverId },
          { requesterId: receiverId, receiverId: requesterId },
        ],
      },
      select: {
        id: true,
        requesterId: true,
        status: true,
        respondedAt: true,
      },
    });

    const accepted = existingMatches.find((m) => m.status === "ACCEPTED");
    if (accepted) {
      return errorResponse(409, "Bu kullanıcıyla zaten aktif bir eşleşmen var.");
    }

    const pending = existingMatches.find((m) => m.status === "PENDING");
    if (pending) {
      return errorResponse(
        409,
        pending.requesterId === requesterId
          ? "Bu kullanıcıya zaten bekleyen bir takas isteğin var."
          : "Bu kullanıcı sana zaten bir takas isteği göndermiş."
      );
    }

    // Eşleşme nedeni istek anında hesaplanır ve kayda bağlanır; Faz 10'daki tek taraflı
    // istekler de kabul edilir, sadece score 0 olur.
    const mutual = await getMutualSkillsBetween(requesterId, receiverId);

    // Aynı yönde daha önce REJECTED/CANCELLED olmuş bir kayıt varsa yeniden PENDING yap.
    const sameDirection = existingMatches.find(
      (m) => m.requesterId === requesterId
    );

    if (
      sameDirection?.status === "REJECTED" &&
      sameDirection.respondedAt &&
      Date.now() - sameDirection.respondedAt.getTime() < REJECTION_COOLDOWN_MS
    ) {
      return errorResponse(
        429,
        "Bu kullanıcı isteğini yakın zamanda reddetti. Bir süre sonra tekrar deneyebilirsin."
      );
    }

    const match = await prisma.$transaction(async (tx) => {
      const saved = sameDirection
        ? await tx.match.update({
            where: { id: sameDirection.id },
            data: { status: "PENDING", note, score: mutual.score, respondedAt: null },
            select: matchSummarySelect,
          })
        : await tx.match.create({
            data: { requesterId, receiverId, note, score: mutual.score },
            select: matchSummarySelect,
          });

      await tx.matchSkill.deleteMany({ where: { matchId: saved.id } });
      if (mutual.skills.length > 0) {
        await tx.matchSkill.createMany({
          data: mutual.skills.map((skill) => ({ ...skill, matchId: saved.id })),
        });
      }

      await tx.notification.create({
        data: {
          userId: receiverId,
          actorId: requesterId,
          type: "MATCH_REQUEST",
          matchId: saved.id,
        },
      });
      return saved;
    });

    invalidateMatchSuggestions(requesterId, receiverId);

    return NextResponse.json(
      { match: { ...match, isMutual: mutual.isMutual } },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return errorResponse(409, "Bu kullanıcıya zaten bir takas isteği gönderdin.");
    }
    console.error("[POST /api/matches] Takas isteği oluşturulamadı:", error);
    return errorResponse(
      500,
      "Takas isteği gönderilemedi. Lütfen tekrar deneyin."
    );
  }
}
