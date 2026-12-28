import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { getAdminOverview, requireAdminApi } from "@/lib/admin";

export async function GET(request: Request) {
  const authz = await requireAdminApi("read", request);
  if (!authz.ok) return authz.response;

  try {
    const overview = await getAdminOverview();
    return NextResponse.json(overview);
  } catch (error) {
    console.error("[GET /api/admin/overview] Yönetim özeti okunamadı:", error);
    return errorResponse(500, "Yönetim özeti yüklenemedi.");
  }
}
