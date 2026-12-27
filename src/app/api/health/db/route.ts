import { NextResponse } from "next/server";
import { rateLimitResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { PUBLIC_RATE_LIMITS, consumeRateLimit, getClientIp } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  // Her çağrı veritabanına gider; herkese açık olduğu için IP bazında sınırlanır.
  const limit = await consumeRateLimit(
    `health:${getClientIp(request.headers)}`,
    PUBLIC_RATE_LIMITS.health
  );
  if (!limit.success) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        ok: true,
        database: "connected",
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error("[DB Health Check] Veritabanı bağlantısı başarısız:", error);
    return NextResponse.json(
      {
        ok: false,
        database: "disconnected",
        error: "Veritabanına bağlanılamadı. Sunucu loglarını kontrol edin.",
      },
      { status: 500, headers: NO_STORE }
    );
  }
}
