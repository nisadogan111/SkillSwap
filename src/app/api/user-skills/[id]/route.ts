import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import {
  assertSameOrigin,
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { invalidateMatchSuggestions } from "@/lib/match-algorithm";
import { prisma } from "@/lib/prisma";
import { SKILL_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { isValidId, userSkillSelect } from "@/lib/skills";
import { updateUserSkillSchema } from "@/lib/validations/skill";

type RouteContext = { params: { id: string } };

type AuthResult =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

async function requireUser(): Promise<AuthResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: errorResponse(401, "Bu işlem için giriş yapmalısınız."),
    };
  }
  const limit = await consumeRateLimit(
    `user-skill-mutate:${session.user.id}`,
    SKILL_RATE_LIMITS.mutateUserSkill
  );
  if (!limit.success) {
    return { ok: false, response: rateLimitResponse(limit.retryAfterSeconds) };
  }
  return { ok: true, userId: session.user.id };
}

// Sahiplik kontrolü where koşulundaki userId ile atomik yapılır. Başkasına ait
// kayıt için 403 yerine 404 dönülür; böylece kaydın varlığı da sızdırılmaz.
const NOT_FOUND_MESSAGE = "Beceri bulunamadı.";

export async function PATCH(request: Request, { params }: RouteContext) {
  const authResult = await requireUser();
  if (!authResult.ok) return authResult.response;

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = updateUserSkillSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const userSkill = await prisma.userSkill.update({
      where: { id: params.id, userId: authResult.userId },
      data: parsed.data,
      select: userSkillSelect,
    });
    invalidateMatchSuggestions(authResult.userId);
    return NextResponse.json({ userSkill });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") return errorResponse(404, NOT_FOUND_MESSAGE);
      if (error.code === "P2002") {
        return errorResponse(
          409,
          "Bu beceri bu etiketle zaten profilinde var."
        );
      }
    }
    console.error("[PATCH /api/user-skills/:id] Beceri güncellenemedi:", error);
    return errorResponse(500, "Beceri güncellenemedi. Lütfen tekrar deneyin.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const authResult = await requireUser();
  if (!authResult.ok) return authResult.response;

  if (!isValidId(params.id)) return errorResponse(404, NOT_FOUND_MESSAGE);

  try {
    await prisma.userSkill.delete({
      where: { id: params.id, userId: authResult.userId },
    });
    invalidateMatchSuggestions(authResult.userId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, NOT_FOUND_MESSAGE);
    }
    console.error("[DELETE /api/user-skills/:id] Beceri silinemedi:", error);
    return errorResponse(500, "Beceri silinemedi. Lütfen tekrar deneyin.");
  }
}
