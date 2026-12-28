import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { assertSameOrigin, errorResponse } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isValidId } from "@/lib/skills";

type RouteContext = { params: { id: string } };

export async function DELETE(request: Request, { params }: RouteContext) {
  const authz = await requireAdminApi("mutate", request);
  if (!authz.ok) return authz.response;

  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!isValidId(params.id)) {
    return errorResponse(404, "Beceri kaydı bulunamadı.");
  }

  try {
    await prisma.userSkill.delete({ where: { id: params.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, "Beceri kaydı bulunamadı.");
    }
    console.error("[DELETE /api/admin/skills/:id] Beceri silinemedi:", error);
    return errorResponse(500, "Beceri silinemedi. Lütfen tekrar deneyin.");
  }
}
