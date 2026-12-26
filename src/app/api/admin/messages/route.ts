import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { getAdminMessages, requireAdminApi } from "@/lib/admin";

export async function GET() {
  const authz = await requireAdminApi("read");
  if (!authz.ok) return authz.response;

  try {
    const messages = await getAdminMessages();
    return NextResponse.json({ messages });
  } catch (error) {
    console.error("[GET /api/admin/messages] Mesaj listesi okunamadı:", error);
    return errorResponse(500, "Mesaj listesi yüklenemedi.");
  }
}
