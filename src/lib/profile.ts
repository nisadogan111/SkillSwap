import { cache } from "react";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

// Herkese açık profilde e-posta ve passwordHash ASLA seçilmez.
export const publicProfileSelect = {
  id: true,
  name: true,
  bio: true,
  avatarUrl: true,
  location: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export type PublicProfile = Prisma.UserGetPayload<{
  select: typeof publicProfileSelect;
}>;

// cuid ~25 karakterdir; anlamsız uzun girdiler veritabanına hiç gitmez.
export function isValidUserId(id: string) {
  return id.length > 0 && id.length <= 64;
}

// cache: generateMetadata ve sayfa aynı istekte tek sorgu paylaşır.
export const getPublicProfile = cache(async (id: string) => {
  if (!isValidUserId(id)) return null;
  return prisma.user.findUnique({
    where: { id },
    select: publicProfileSelect,
  });
});
