import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import {
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { prisma } from "@/lib/prisma";
import {
  PUBLIC_RATE_LIMITS,
  SKILL_RATE_LIMITS,
  consumeRateLimit,
  getClientIp,
} from "@/lib/rate-limit";
import { slugifySkillName } from "@/lib/skill-options";
import { skillSelect } from "@/lib/skills";
import { createSkillSchema, skillQuerySchema } from "@/lib/validations/skill";

const SKILL_LIST_LIMIT = 50;

function findExistingSkill(name: string, slug: string) {
  return prisma.skill.findFirst({
    where: {
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: skillSelect,
  });
}

export async function GET(request: Request) {
  const limit = await consumeRateLimit(
    `public-read:${getClientIp(request.headers)}`,
    PUBLIC_RATE_LIMITS.read
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const { searchParams } = new URL(request.url);
  const parsed = skillQuerySchema.safeParse({
    category: searchParams.get("category") ?? undefined,
    q: searchParams.get("q") ?? undefined,
  });
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const { category, q } = parsed.data;

  try {
    // Skill_category_name_idx: kategori filtresi + isme göre sıralama.
    // Skill_*_trgm_idx (GIN, pg_trgm): ILIKE '%q%' aramaları tam tablo taraması yapmaz.
    const skills = await prisma.skill.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: skillSelect,
      orderBy: { name: "asc" },
      take: SKILL_LIST_LIMIT,
    });
    return NextResponse.json({ skills });
  } catch (error) {
    console.error("[GET /api/skills] Beceriler okunamadı:", error);
    return errorResponse(500, "Beceriler yüklenemedi.");
  }
}

export async function POST(request: Request) {
  // Middleware /api rotalarını kapsamaz; yetki kontrolü burada zorunludur.
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse(401, "Bu işlem için giriş yapmalısınız.");
  }

  const limit = await consumeRateLimit(
    `skill-create:${session.user.id}`,
    SKILL_RATE_LIMITS.createSkill
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createSkillSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const { name, category, description } = parsed.data;
  const slug = slugifySkillName(name);

  try {
    // Aynı beceri zaten katalogdaysa kopyası oluşturulmaz, mevcut kayıt döner.
    const existing = await findExistingSkill(name, slug);
    if (existing) {
      return NextResponse.json({ skill: existing, created: false });
    }

    const skill = await prisma.skill.create({
      data: {
        name,
        slug,
        category,
        description: description ?? null,
        createdById: session.user.id,
      },
      select: skillSelect,
    });
    return NextResponse.json({ skill, created: true }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await findExistingSkill(name, slug);
      if (existing) {
        return NextResponse.json({ skill: existing, created: false });
      }
    }
    console.error("[POST /api/skills] Beceri oluşturulamadı:", error);
    return errorResponse(500, "Beceri oluşturulamadı. Lütfen tekrar deneyin.");
  }
}
