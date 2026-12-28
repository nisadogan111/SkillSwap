import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { getAdminMatches, requireAdminApi } from "@/lib/admin";

export async function GET(request: Request) {
  const authz = await requireAdminApi("read", request);
  if (!authz.ok) return authz.response;

  try {
    const matches = await getAdminMatches();
    return NextResponse.json({ matches });
  } catch (error) {
    console.error("[GET /api/admin/matches] Eşleşme listesi okunamadı:", error);
    return errorResponse(500, "Eşleşme listesi yüklenemedi.");
  }
}
