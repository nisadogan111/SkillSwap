// Bellek içi sabit pencere rate limiter.
// Tek sunucu süreci için yeterlidir; Vercel gibi çok örnekli ortamlarda
// (Faz 16) Upstash Redis gibi paylaşımlı bir depoya taşınmalıdır.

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

const IP_MAX_LENGTH = 45;

// Başlık istemci tarafından gönderilebilir; anahtar şişirmesini önlemek için uzunluk sınırlanır.
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0].trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, IP_MAX_LENGTH) : "unknown";
}

export const AUTH_RATE_LIMITS = {
  login: { limit: 5, windowMs: 15 * 60 * 1000 },
  // X-Forwarded-For sahtelenip IP değiştirilse bile tek hesaba kaba kuvvet sınırlanır.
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
