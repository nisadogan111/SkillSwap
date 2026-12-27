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
import { prisma } from "@/lib/prisma";
import { SKILL_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { slugifySkillName } from "@/lib/skill-options";
import { isValidId, skillSelect } from "@/lib/skills";
import { updateSkillSchema } from "@/lib/validations/skill";

type RouteContext = { params: { id: string } };

type AuthorizeResult =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

// Katalog paylaşımlı olduğu için sahiplik yetmez: başka kullanıcıların
// profilindeki beceri değiştirilemez veya silinemez (silme cascade ile onlarınkini de siler).
async function authorizeSkillOwner(skillId: string): Promise<AuthorizeResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: errorResponse(401, "Bu işlem için giriş yapmalısınız."),
    };
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(`skill-mutate:${userId}`, SKILL_RATE_LIMITS.mutateSkill);
  if (!limit.success) {
    return { ok: false, response: rateLimitResponse(limit.retryAfterSeconds) };
  }

  if (!isValidId(skillId)) {
    return { ok: false, response: errorResponse(404, "Beceri bulunamadı.") };
  }

  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    select: { createdById: true },
  });
  if (!skill) {
    return { ok: false, response: errorResponse(404, "Beceri bulunamadı.") };
  }
  if (skill.createdById !== userId) {
    return {
      ok: false,
      response: errorResponse(
        403,
        "Yalnızca kendi eklediğin becerileri değiştirebilirsin."
      ),
    };
  }

  const usedByOthers = await prisma.userSkill.count({
    where: { skillId, userId: { not: userId } },
  });
  if (usedByOthers > 0) {
    return {
      ok: false,
      response: errorResponse(
        409,
        "Bu beceri başka kullanıcılar tarafından da kullanıldığı için değiştirilemez."
      ),
    };
  }

  return { ok: true, userId };
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const authz = await authorizeSkillOwner(params.id);
    if (!authz.ok) return authz.response;

    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const parsed = updateSkillSchema.safeParse(body.body);
    if (!parsed.success) return validationErrorResponse(parsed.error);

    const { name, ...rest } = parsed.data;
    const skill = await prisma.skill.update({
      where: { id: params.id, createdById: authz.userId },
      data: {
        ...rest,
        ...(name ? { name, slug: slugifySkillName(name) } : {}),
      },
      select: skillSelect,
    });
    return NextResponse.json({ skill });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return errorResponse(409, "Bu isimde bir beceri zaten var.", {
          fieldErrors: { name: ["Bu isimde bir beceri zaten var."] },
        });
      }
      if (error.code === "P2025") {
        return errorResponse(404, "Beceri bulunamadı.");
      }
    }
    console.error("[PATCH /api/skills/:id] Beceri güncellenemedi:", error);
    return errorResponse(500, "Beceri güncellenemedi. Lütfen tekrar deneyin.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const authz = await authorizeSkillOwner(params.id);
    if (!authz.ok) return authz.response;

    await prisma.skill.delete({
      where: { id: params.id, createdById: authz.userId },
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, "Beceri bulunamadı.");
    }
    console.error("[DELETE /api/skills/:id] Beceri silinemedi:", error);
    return errorResponse(500, "Beceri silinemedi. Lütfen tekrar deneyin.");
  }
}
