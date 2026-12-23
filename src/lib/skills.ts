import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { MAX_USER_SKILLS } from "@/lib/skill-options";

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
