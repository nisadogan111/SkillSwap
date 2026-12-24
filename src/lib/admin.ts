import { cache } from "react";
import type { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const isAdminRole = (role: Role | null | undefined) => role === "ADMIN";

// Yetki her zaman veritabanından okunur; JWT içindeki role güvenilmez.
export const getUserRole = cache(async (userId: string): Promise<Role | null> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return user?.role ?? null;
});

export async function userIsAdmin(userId: string): Promise<boolean> {
  return isAdminRole(await getUserRole(userId));
}

export async function getAdminOverview() {
  const [userCount, skillCount, userSkillCount, matchCount, conversationCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.skill.count(),
      prisma.userSkill.count(),
      prisma.match.count(),
      prisma.conversation.count(),
    ]);

  const [users, skills, matches] = await Promise.all([
    prisma.user.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        location: true,
        createdAt: true,
        _count: { select: { userSkills: true, sentMatches: true, receivedMatches: true } },
      },
    }),
    prisma.skill.findMany({
      take: 50,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        category: true,
        createdAt: true,
        _count: { select: { userSkills: true } },
      },
    }),
    prisma.match.findMany({
      take: 50,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        createdAt: true,
        requester: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return {
    stats: {
      users: userCount,
      skills: skillCount,
      userSkills: userSkillCount,
      matches: matchCount,
      conversations: conversationCount,
    },
    users,
    skills,
    matches,
  };
}
