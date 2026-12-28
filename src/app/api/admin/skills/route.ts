import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { getAdminSkills, requireAdminApi } from "@/lib/admin";

export async function GET(request: Request) {
  const authz = await requireAdminApi("read", request);
  if (!authz.ok) return authz.response;

  try {
    const skills = await getAdminSkills();
    return NextResponse.json({ skills });
  } catch (error) {
    console.error("[GET /api/admin/skills] Beceri listesi okunamadı:", error);
    return errorResponse(500, "Beceri listesi yüklenemedi.");
  }
}
