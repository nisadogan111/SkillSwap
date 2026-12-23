import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { matchSummarySelect } from "@/lib/matches";
import { prisma } from "@/lib/prisma";
import { MATCH_RATE_LIMITS, rateLimit } from "@/lib/rate-limit";
import { isValidId } from "@/lib/skills";
import { createMatchSchema } from "@/lib/validations/match";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Takas isteği göndermek için giriş yapmalısınız.");
  }

  const requesterId = session.user.id;
  const limit = rateLimit(`match-create:${requesterId}`, MATCH_RATE_LIMITS.create);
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

    // Aynı yönde daha önce REJECTED/CANCELLED olmuş bir kayıt varsa yeniden PENDING yap.
    const sameDirection = existingMatches.find(
      (m) => m.requesterId === requesterId
    );

    const match = sameDirection
      ? await prisma.match.update({
          where: { id: sameDirection.id },
          data: { status: "PENDING", note },
          select: matchSummarySelect,
        })
      : await prisma.match.create({
          data: { requesterId, receiverId, note },
          select: matchSummarySelect,
        });

    return NextResponse.json({ match }, { status: 201 });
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
