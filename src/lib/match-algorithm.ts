import { revalidateTag, unstable_cache } from "next/cache";
import type { MatchSide, SkillLevel, SkillType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { MATCH_SUGGESTIONS_DEFAULT_LIMIT } from "@/lib/validations/match";

// Eşleşme kuralı: A'nın öğrenmek istediği (LEARN) beceriyi B biliyor (TEACH)
// VE B'nin öğrenmek istediği beceriyi A biliyor olmalıdır. Tek yönlü örtüşme öneri değildir.

const SUGGESTION_CACHE_SECONDS = 300;
// Puanlama bellekte yapıldığı için aday havuzu sınırlı tutulur.
const CANDIDATE_POOL_SIZE = 100;

export type MatchedSkill = {
  id: string;
  name: string;
  category: string;
  level: SkillLevel;
};

export type MatchSuggestion = {
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    location: string | null;
  };
  // Senin öğrenmek istediğin ve onun bildiği beceriler.
  theyTeachYou: MatchedSkill[];
  // Senin bildiğin ve onun öğrenmek istediği beceriler.
  youTeachThem: MatchedSkill[];
  score: number;
};

export type MatchSuggestionsResult = {
  suggestions: MatchSuggestion[];
  hasTeach: boolean;
  hasLearn: boolean;
};

type SkillRef = { skillId: string; type: SkillType };

export type MutualSkillsResult = {
  isMutual: boolean;
  score: number;
  skills: { skillId: string; taughtBy: MatchSide }[];
};

function splitByType(skills: SkillRef[]) {
  const teach = new Set<string>();
  const learn = new Set<string>();
  for (const { skillId, type } of skills) {
    (type === "TEACH" ? teach : learn).add(skillId);
  }
  return { teach, learn };
}

// İki kullanıcı arasındaki örtüşmeyi saf olarak hesaplar; skor yalnızca karşılıklıysa verilir.
export function computeMutualSkills(
  requesterSkills: SkillRef[],
  receiverSkills: SkillRef[]
): MutualSkillsResult {
  const requester = splitByType(requesterSkills);
  const receiver = splitByType(receiverSkills);

  const requesterTeaches = Array.from(requester.teach).filter((id) =>
    receiver.learn.has(id)
  );
  const receiverTeaches = Array.from(receiver.teach).filter((id) =>
    requester.learn.has(id)
  );

  const isMutual = requesterTeaches.length > 0 && receiverTeaches.length > 0;

  return {
    isMutual,
    score: isMutual ? requesterTeaches.length + receiverTeaches.length : 0,
    skills: [
      ...requesterTeaches.map((skillId) => ({
        skillId,
        taughtBy: "REQUESTER" as const,
      })),
      ...receiverTeaches.map((skillId) => ({
        skillId,
        taughtBy: "RECEIVER" as const,
      })),
    ],
  };
}

// Tek sorguda iki kullanıcının becerilerini okur (UserSkill_userId_idx).
export async function getMutualSkillsBetween(
  requesterId: string,
  receiverId: string
): Promise<MutualSkillsResult> {
  const rows = await prisma.userSkill.findMany({
    where: { userId: { in: [requesterId, receiverId] } },
    select: { userId: true, skillId: true, type: true },
  });

  return computeMutualSkills(
    rows.filter((row) => row.userId === requesterId),
    rows.filter((row) => row.userId === receiverId)
  );
}

// Bekleyen veya kabul edilmiş eşleşmesi olan kullanıcılar tekrar önerilmez.
async function getActiveMatchPartnerIds(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      status: { in: ["PENDING", "ACCEPTED"] },
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    select: { requesterId: true, receiverId: true },
  });
  return matches.map((m) =>
    m.requesterId === userId ? m.receiverId : m.requesterId
  );
}

async function computeMatchSuggestions(
  userId: string
): Promise<MatchSuggestionsResult> {
  const mySkills = await prisma.userSkill.findMany({
    where: { userId },
    select: { skillId: true, type: true },
  });
  const { teach, learn } = splitByType(mySkills);
  const hasTeach = teach.size > 0;
  const hasLearn = learn.size > 0;

  if (!hasTeach || !hasLearn) {
    return { suggestions: [], hasTeach, hasLearn };
  }

  const teachIds = Array.from(teach);
  const learnIds = Array.from(learn);
  const excludedIds = await getActiveMatchPartnerIds(userId);

  // Her iki "some" koşulu da UserSkill_skillId_type_idx indeksini kullanır.
  const candidates = await prisma.user.findMany({
    where: {
      id: { notIn: [userId, ...excludedIds] },
      AND: [
        { userSkills: { some: { type: "TEACH", skillId: { in: learnIds } } } },
        { userSkills: { some: { type: "LEARN", skillId: { in: teachIds } } } },
      ],
    },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      location: true,
      userSkills: {
        where: {
          OR: [
            { type: "TEACH", skillId: { in: learnIds } },
            { type: "LEARN", skillId: { in: teachIds } },
          ],
        },
        select: {
          type: true,
          level: true,
          skill: { select: { id: true, name: true, category: true } },
        },
      },
    },
    take: CANDIDATE_POOL_SIZE,
  });

  const suggestions = candidates.map<MatchSuggestion>(
    ({ userSkills, ...user }) => {
      const theyTeachYou: MatchedSkill[] = [];
      const youTeachThem: MatchedSkill[] = [];
      for (const { type, level, skill } of userSkills) {
        (type === "TEACH" ? theyTeachYou : youTeachThem).push({
          ...skill,
          level,
        });
      }
      return {
        user,
        theyTeachYou,
        youTeachThem,
        score: theyTeachYou.length + youTeachThem.length,
      };
    }
  );

  // Önce toplam örtüşme, eşitlikte daha dengeli takas, sonra isim.
  suggestions.sort(
    (a, b) =>
      b.score - a.score ||
      Math.min(b.theyTeachYou.length, b.youTeachThem.length) -
        Math.min(a.theyTeachYou.length, a.youTeachThem.length) ||
      a.user.name.localeCompare(b.user.name, "tr-TR")
  );

  return { suggestions, hasTeach, hasLearn };
}

export function matchSuggestionsTag(userId: string) {
  return `match-suggestions:${userId}`;
}

// Önbellek anahtarı userId içerir; bir kullanıcının önerileri başkasına dönmez.
// Kendi becerilerin veya eşleşmelerin değişince etiket anında geçersiz kılınır;
// diğer kullanıcıların beceri değişiklikleri en geç SUGGESTION_CACHE_SECONDS içinde yansır.
export async function getMatchSuggestions(
  userId: string,
  limit = MATCH_SUGGESTIONS_DEFAULT_LIMIT
): Promise<MatchSuggestionsResult> {
  const cached = unstable_cache(
    () => computeMatchSuggestions(userId),
    ["match-suggestions", userId],
    {
      tags: [matchSuggestionsTag(userId)],
      revalidate: SUGGESTION_CACHE_SECONDS,
    }
  );
  const result = await cached();
  return { ...result, suggestions: result.suggestions.slice(0, limit) };
}

export function invalidateMatchSuggestions(...userIds: string[]) {
  for (const userId of userIds) {
    revalidateTag(matchSuggestionsTag(userId));
  }
}
