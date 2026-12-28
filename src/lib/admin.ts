import { cache } from "react";
import type { Role } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { errorResponse, rateLimitResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { ADMIN_RATE_LIMITS, consumeRateLimit } from "@/lib/rate-limit";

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

export async function getPanelHref(userId: string): Promise<"/admin" | "/dashboard"> {
  return (await userIsAdmin(userId)) ? "/admin" : "/dashboard";
}

// CVE-2025-29927: bu başlık middleware'i atlatmak için kullanılır.
// Admin API yetkisi başlığa bakmadan her zaman auth() + DB rolü ile doğrulanır;
// başlık varsa istek ayrıca reddedilir.
export const MIDDLEWARE_BYPASS_HEADER = "x-middleware-subrequest";

type HeaderReader = { get(name: string): string | null };

export function hasMiddlewareBypassHeader(
  source?: HeaderReader | Request | null
): boolean {
  if (!source) return false;
  const headers = source instanceof Request ? source.headers : source;
  return Boolean(headers.get(MIDDLEWARE_BYPASS_HEADER));
}

async function readRequestHeaders(
  request?: Request
): Promise<HeaderReader | null> {
  if (request) return request.headers;
  try {
    const { headers } = await import("next/headers");
    return headers();
  } catch {
    return null;
  }
}

export async function requireAdminPage(callbackPath = "/admin") {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackPath)}`);
  }
  // JWT rolüne güvenilmez; yetki her zaman veritabanından okunur.
  if (!(await userIsAdmin(userId))) {
    notFound();
  }
  return { ...session, user: { ...session.user, id: userId } };
}

type AdminAuthResult =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

export async function requireAdminApi(
  kind: "read" | "mutate" = "read",
  request?: Request
): Promise<AdminAuthResult> {
  const incomingHeaders = await readRequestHeaders(request);
  if (hasMiddlewareBypassHeader(incomingHeaders)) {
    return {
      ok: false,
      response: errorResponse(403, "Geçersiz istek."),
    };
  }

  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: errorResponse(401, "Bu işlem için giriş yapmalısınız."),
    };
  }

  if (!(await userIsAdmin(session.user.id))) {
    return {
      ok: false,
      response: errorResponse(403, "Bu işlem için yönetici yetkisi gerekir."),
    };
  }

  const limit = await consumeRateLimit(
    `admin-${kind}:${session.user.id}`,
    kind === "read" ? ADMIN_RATE_LIMITS.read : ADMIN_RATE_LIMITS.mutate
  );
  if (!limit.success) {
    return { ok: false, response: rateLimitResponse(limit.retryAfterSeconds) };
  }

  return { ok: true, userId: session.user.id };
}

const LIST_LIMIT = 100;

export async function getAdminStats() {
  const [users, skills, matches, messages, admins] = await Promise.all([
    prisma.user.count(),
    prisma.userSkill.count(),
    prisma.match.count(),
    prisma.message.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
  ]);

  return { users, skills, matches, messages, admins };
}

export async function getAdminUsers() {
  return prisma.user.findMany({
    take: LIST_LIMIT,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { userSkills: true } },
    },
  });
}

export async function getAdminSkills() {
  return prisma.userSkill.findMany({
    take: LIST_LIMIT,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      createdAt: true,
      skill: { select: { id: true, name: true, category: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getAdminMatches() {
  return prisma.match.findMany({
    take: LIST_LIMIT,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      status: true,
      score: true,
      createdAt: true,
      requester: { select: { id: true, name: true, email: true } },
      receiver: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getAdminMessages() {
  return prisma.message.findMany({
    take: LIST_LIMIT,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      content: true,
      createdAt: true,
      sender: { select: { id: true, name: true, email: true } },
      conversation: {
        select: {
          id: true,
          userA: { select: { name: true } },
          userB: { select: { name: true } },
        },
      },
    },
  });
}

export async function getAdminOverview() {
  const [stats, users, skills, matches, messages] = await Promise.all([
    getAdminStats(),
    getAdminUsers(),
    getAdminSkills(),
    getAdminMatches(),
    getAdminMessages(),
  ]);

  return { stats, users, skills, matches, messages };
}

export type AdminOverview = Awaited<ReturnType<typeof getAdminOverview>>;
export type AdminUserRow = AdminOverview["users"][number];
export type AdminSkillRow = AdminOverview["skills"][number];
export type AdminMatchRow = AdminOverview["matches"][number];
export type AdminMessageRow = AdminOverview["messages"][number];
