import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth, unstable_update } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  getPublicProfile,
  isValidUserId,
  publicProfileSelect,
} from "@/lib/profile";
import {
  PROFILE_RATE_LIMITS,
  PUBLIC_RATE_LIMITS,
  getClientIp,
  rateLimit,
} from "@/lib/rate-limit";
import { updateProfileSchema } from "@/lib/validations/profile";

type RouteContext = { params: { id: string } };

function errorResponse(
  status: number,
  error: string,
  extra?: Record<string, unknown>,
  headers?: HeadersInit
) {
  return NextResponse.json({ error, ...extra }, { status, headers });
}

export async function GET(request: Request, { params }: RouteContext) {
  const limit = rateLimit(
    `public-read:${getClientIp(request.headers)}`,
    PUBLIC_RATE_LIMITS.read
  );
  if (!limit.success) {
    return errorResponse(
      429,
      "Çok fazla istek gönderdin. Lütfen biraz sonra tekrar dene.",
      undefined,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  try {
    const profile = await getPublicProfile(params.id);
    if (!profile) return errorResponse(404, "Kullanıcı bulunamadı.");
    return NextResponse.json({ profile });
  } catch (error) {
    console.error("[GET /api/users/:id] Profil okunamadı:", error);
    return errorResponse(500, "Profil yüklenemedi.");
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  // Middleware /api rotalarını kapsamaz; yetki kontrolü burada zorunludur.
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }

  if (!isValidUserId(params.id) || session.user.id !== params.id) {
    return errorResponse(403, "Yalnızca kendi profilinizi düzenleyebilirsiniz.");
  }

  const limit = rateLimit(
    `profile-update:${session.user.id}`,
    PROFILE_RATE_LIMITS.update
  );
  if (!limit.success) {
    return errorResponse(
      429,
      "Çok fazla güncelleme denemesi. Lütfen biraz sonra tekrar deneyin.",
      undefined,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return errorResponse(415, "İstek gövdesi JSON olmalıdır.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Geçersiz JSON gövdesi.");
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    const { fieldErrors, formErrors } = parsed.error.flatten();
    return errorResponse(
      400,
      formErrors[0] ?? "Lütfen hatalı alanları düzeltin.",
      { fieldErrors }
    );
  }

  try {
    const profile = await prisma.user.update({
      where: { id: session.user.id },
      data: parsed.data,
      select: publicProfileSelect,
    });

    // Paneldeki ad/avatar oturumdan okunur; JWT'yi tazele.
    try {
      await unstable_update({});
    } catch (error) {
      console.error("[PATCH /api/users/:id] Oturum yenilenemedi:", error);
    }

    return NextResponse.json({ profile });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, "Kullanıcı bulunamadı.");
    }
    console.error("[PATCH /api/users/:id] Profil güncellenemedi:", error);
    return errorResponse(500, "Profil güncellenemedi. Lütfen tekrar deneyin.");
  }
}
