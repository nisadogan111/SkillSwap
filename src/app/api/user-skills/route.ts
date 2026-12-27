import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { invalidateMatchSuggestions } from "@/lib/match-algorithm";
import { prisma } from "@/lib/prisma";
import { SKILL_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";
import { MAX_USER_SKILLS, SKILL_TYPE_LABELS } from "@/lib/skill-options";
import { getUserSkillsPage, userSkillSelect } from "@/lib/skills";
import {
  createUserSkillSchema,
  userSkillQuerySchema,
} from "@/lib/validations/skill";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }

  const { searchParams } = new URL(request.url);
  const parsed = userSkillQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    type: searchParams.get("type") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    q: searchParams.get("q") ?? undefined,
  });
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const limit = await consumeRateLimit(
    `user-skill-read:${session.user.id}`,
    SKILL_RATE_LIMITS.readUserSkill
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    const { items, pagination, summary } = await getUserSkillsPage(
      session.user.id,
      parsed.data
    );
    return NextResponse.json({
      userSkills: items,
      pagination,
      summary,
    });
  } catch (error) {
    console.error("[GET /api/user-skills] Beceriler okunamadı:", error);
    return errorResponse(500, "Becerilerin yüklenemedi.");
  }
}

export async function POST(request: Request) {
  // userId istemciden alınmaz; kayıt her zaman oturumdaki kullanıcıya bağlanır.
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }
  const userId = session.user.id;

  const limit = await consumeRateLimit(
    `user-skill-mutate:${userId}`,
    SKILL_RATE_LIMITS.mutateUserSkill
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createUserSkillSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const { skillId, type, level, notes } = parsed.data;

  try {
    const count = await prisma.userSkill.count({ where: { userId } });
    if (count >= MAX_USER_SKILLS) {
      return errorResponse(
        422,
        `En fazla ${MAX_USER_SKILLS} beceri ekleyebilirsin. Yenisini eklemek için birini sil.`
      );
    }

    const userSkill = await prisma.userSkill.create({
      data: { userId, skillId, type, level, notes: notes ?? null },
      select: userSkillSelect,
    });
    invalidateMatchSuggestions(userId);
    return NextResponse.json({ userSkill }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return errorResponse(
          409,
          `Bu beceriyi zaten "${SKILL_TYPE_LABELS[type]}" olarak eklemişsin.`
        );
      }
      if (error.code === "P2003") {
        return errorResponse(404, "Seçilen beceri bulunamadı.", {
          fieldErrors: { skillId: ["Seçilen beceri bulunamadı."] },
        });
      }
    }
    console.error("[POST /api/user-skills] Beceri eklenemedi:", error);
    return errorResponse(500, "Beceri eklenemedi. Lütfen tekrar deneyin.");
  }
}
