// Paylaşılan hız sınırlayıcı: önce PostgreSQL (Vercel çok örnek), olmazsa bellek içi yedek.
// Bellek içi yol birim testleri ve veritabanı kesintisi için korunur.

import { prisma } from "@/lib/prisma";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    buckets.forEach((b, k) => {
      if (b.resetAt <= now) buckets.delete(k);
    });
  }

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  bucket.count += 1;
  return { success: true, remaining: limit - bucket.count, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

type RateLimitRow = { count: number; resetAt: Date };

export async function consumeRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): Promise<RateLimitResult> {
  try {
    const resetAt = new Date(Date.now() + options.windowMs);
    const rows = await prisma.$queryRaw<RateLimitRow[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitBucket"."resetAt" <= NOW() THEN ${resetAt}
          ELSE "RateLimitBucket"."resetAt"
        END
      RETURNING "count", "resetAt"
    `;
    const row = rows[0];
    if (!row) return rateLimit(key, options);

    const resetAtMs = new Date(row.resetAt).getTime();
    if (row.count > options.limit) {
      return {
        success: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((resetAtMs - Date.now()) / 1000)
        ),
      };
    }

    return {
      success: true,
      remaining: Math.max(0, options.limit - row.count),
      retryAfterSeconds: 0,
    };
  } catch {
    return rateLimit(key, options);
  }
}

export async function resetRateLimitShared(key: string) {
  resetRateLimit(key);
  try {
    await prisma.$executeRaw`DELETE FROM "RateLimitBucket" WHERE "key" = ${key}`;
  } catch {
    // Bellek içi sayaç zaten temizlendi.
  }
}

const IP_MAX_LENGTH = 45;
const IPV4_PATTERN =
  /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_PATTERN = /^[0-9a-fA-F:]+$/;

function normalizeIp(value: string | undefined): string | null {
  if (!value) return null;
  const ip = value.trim().slice(0, IP_MAX_LENGTH);
  if (!ip) return null;
  if (IPV4_PATTERN.test(ip) || (ip.includes(":") && IPV6_PATTERN.test(ip))) {
    return ip;
  }
  return null;
}

// Vercel x-real-ip / x-forwarded-for değerlerini kendisi yazar.
// Biçimi bozuk başlıklar kova şişirmesin diye reddedilir.
export function getClientIp(headers: Headers): string {
  const realIp = normalizeIp(headers.get("x-real-ip") ?? undefined);
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for")?.split(",")[0];
  return normalizeIp(forwarded) ?? "unknown";
}

export const AUTH_RATE_LIMITS = {
  login: { limit: 5, windowMs: 15 * 60 * 1000 },
  // IP sahtelenip değiştirilse bile tek hesaba kaba kuvvet sınırlanır.
  loginPerEmail: { limit: 20, windowMs: 15 * 60 * 1000 },
  register: { limit: 5, windowMs: 60 * 60 * 1000 },
} as const;

export const PUBLIC_RATE_LIMITS = {
  // Oturum gerektirmeyen uçlar IP bazında sınırlanır (kazıma / DoS).
  read: { limit: 300, windowMs: 10 * 60 * 1000 },
  health: { limit: 30, windowMs: 60 * 1000 },
} as const;

export const PROFILE_RATE_LIMITS = {
  update: { limit: 20, windowMs: 10 * 60 * 1000 },
} as const;

export const SKILL_RATE_LIMITS = {
  // Katalog herkese açık olduğu için yeni beceri oluşturma daha sıkı sınırlanır.
  createSkill: { limit: 10, windowMs: 60 * 60 * 1000 },
  mutateSkill: { limit: 20, windowMs: 10 * 60 * 1000 },
  mutateUserSkill: { limit: 60, windowMs: 10 * 60 * 1000 },
  readUserSkill: { limit: 120, windowMs: 10 * 60 * 1000 },
} as const;

export const MATCH_RATE_LIMITS = {
  create: { limit: 20, windowMs: 10 * 60 * 1000 },
  read: { limit: 120, windowMs: 10 * 60 * 1000 },
  respond: { limit: 60, windowMs: 10 * 60 * 1000 },
} as const;

export const NOTIFICATION_RATE_LIMITS = {
  // Bildirim zili 30 sn'de bir sayaç sorgular; birkaç açık sekme için pay bırakılır.
  read: { limit: 300, windowMs: 10 * 60 * 1000 },
  mutate: { limit: 60, windowMs: 10 * 60 * 1000 },
} as const;

export const MESSAGE_RATE_LIMITS = {
  // Açık sohbet ekranı yeni mesajları ?after= ile sık yoklar.
  read: { limit: 600, windowMs: 10 * 60 * 1000 },
  send: { limit: 30, windowMs: 60 * 1000 },
  mutate: { limit: 120, windowMs: 10 * 60 * 1000 },
} as const;

export const ADMIN_RATE_LIMITS = {
  read: { limit: 60, windowMs: 10 * 60 * 1000 },
  mutate: { limit: 40, windowMs: 10 * 60 * 1000 },
} as const;

export const SESSION_RATE_LIMITS = {
  create: { limit: 20, windowMs: 10 * 60 * 1000 },
  read: { limit: 120, windowMs: 10 * 60 * 1000 },
  mutate: { limit: 40, windowMs: 10 * 60 * 1000 },
} as const;

export const POINTS_RATE_LIMITS = {
  read: { limit: 120, windowMs: 10 * 60 * 1000 },
} as const;
