import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      database: "connected",
    });
  } catch (error) {
    console.error("[DB Health Check] Veritabanı bağlantısı başarısız:", error);
    return NextResponse.json(
      {
        ok: false,
        database: "disconnected",
        error: "Veritabanına bağlanılamadı. Sunucu loglarını kontrol edin.",
      },
      { status: 500 }
    );
  }
}
