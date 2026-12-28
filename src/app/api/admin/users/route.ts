import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { getAdminUsers, requireAdminApi } from "@/lib/admin";

export async function GET(request: Request) {
  const authz = await requireAdminApi("read", request);
  if (!authz.ok) return authz.response;

  try {
    const users = await getAdminUsers();
    return NextResponse.json({ users });
  } catch (error) {
    console.error("[GET /api/admin/users] Kullanıcı listesi okunamadı:", error);
    return errorResponse(500, "Kullanıcı listesi yüklenemedi.");
  }
}
