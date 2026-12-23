import { cache } from "react";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  MAX_USER_SKILLS,
  type SkillCategory,
  type SkillTypeValue,
} from "@/lib/skill-options";
import { USER_SKILLS_DEFAULT_LIMIT } from "@/lib/validations/skill";

export const skillSelect = {
  id: true,
  name: true,
  slug: true,
  category: true,
  description: true,
  createdById: true,
} satisfies Prisma.SkillSelect;

export const userSkillSelect = {
  id: true,
  type: true,
  level: true,
  notes: true,
  createdAt: true,
  skill: { select: skillSelect },
} satisfies Prisma.UserSkillSelect;

export type SkillDto = Prisma.SkillGetPayload<{ select: typeof skillSelect }>;
export type UserSkillDto = Prisma.UserSkillGetPayload<{
  select: typeof userSkillSelect;
}>;

export const userSkillDetailSelect = {
  id: true,
  type: true,
  level: true,
  notes: true,
  createdAt: true,
  skill: {
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      description: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      location: true,
      bio: true,
    },
  },
} satisfies Prisma.UserSkillSelect;

export type UserSkillDetailDto = Prisma.UserSkillGetPayload<{
  select: typeof userSkillDetailSelect;
}>;

// React.cache: generateMetadata ve sayfa bileşeni aynı istek içinde tek DB sorgusu atar.
export const getUserSkillDetail = cache(
  async (id: string): Promise<UserSkillDetailDto | null> => {
    if (!isValidId(id)) return null;
    return prisma.userSkill.findUnique({
      where: { id },
      select: userSkillDetailSelect,
    });
  }
);

// cuid ~25 karakterdir; anlamsız uzun girdiler veritabanına hiç gitmez.
export function isValidId(id: string) {
  return id.length > 0 && id.length <= 64;
}

// UserSkill_userId_idx indeksini kullanır.
export function getUserSkills(userId: string) {
  return prisma.userSkill.findMany({
    where: { userId },
    select: userSkillSelect,
    orderBy: { createdAt: "desc" },
    take: MAX_USER_SKILLS,
  });
}

export type GetUserSkillsPageOptions = {
  page?: number;
  limit?: number;
  type?: SkillTypeValue;
  category?: SkillCategory;
  q?: string;
};

function buildSearchFilter(q: string): Prisma.UserSkillWhereInput {
  const contains = { contains: q, mode: "insensitive" } as const;
  return {
    OR: [
      { skill: { name: contains } },
      { skill: { description: contains } },
      { notes: contains },
    ],
  };
}

// Yalnızca oturumdaki kullanıcının (userId) becerilerini sayfalı döndürür.
// userId indeksi sonucu en fazla MAX_USER_SKILLS satıra daraltır; arama bu küme üzerinde çalışır.
export async function getUserSkillsPage(
  userId: string,
  options: GetUserSkillsPageOptions = {}
) {
  const limit = options.limit ?? USER_SKILLS_DEFAULT_LIMIT;
  const requestedPage = options.page ?? 1;

  const where: Prisma.UserSkillWhereInput = {
    userId,
    ...(options.type ? { type: options.type } : {}),
    ...(options.category ? { skill: { category: options.category } } : {}),
    ...(options.q ? { AND: [buildSearchFilter(options.q)] } : {}),
  };

  const [total, typeCounts] = await Promise.all([
    prisma.userSkill.count({ where }),
    prisma.userSkill.groupBy({
      by: ["type"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  const teachCount =
    typeCounts.find((entry) => entry.type === "TEACH")?._count._all ?? 0;
  const learnCount =
    typeCounts.find((entry) => entry.type === "LEARN")?._count._all ?? 0;
  const totalAll = teachCount + learnCount;

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  const items =
    total === 0
      ? []
      : await prisma.userSkill.findMany({
          where,
          select: userSkillSelect,
          orderBy: [{ skill: { category: "asc" } }, { createdAt: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
    summary: {
      totalAll,
      teachCount,
      learnCount,
    },
  };
}
