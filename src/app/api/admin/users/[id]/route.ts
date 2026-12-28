import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import {
  assertSameOrigin,
  errorResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";
import { requireAdminApi } from "@/lib/admin";
import { isValidUserId } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { updateAdminUserRoleSchema } from "@/lib/validations/admin";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authz = await requireAdminApi("mutate", request);
  if (!authz.ok) return authz.response;

  if (!isValidUserId(params.id)) {
    return errorResponse(404, "Kullanıcı bulunamadı.");
  }

  if (params.id === authz.userId) {
    return errorResponse(400, "Kendi rolünüzü değiştiremezsiniz.");
  }

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = updateAdminUserRoleSchema.safeParse(body.body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const target = await prisma.user.findUnique({
      where: { id: params.id },
      select: { id: true, role: true },
    });
    if (!target) return errorResponse(404, "Kullanıcı bulunamadı.");

    if (target.role === "ADMIN" && parsed.data.role === "USER") {
      const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
      if (adminCount <= 1) {
        return errorResponse(409, "Son yöneticinin rolü düşürülemez.");
      }
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: { role: parsed.data.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { userSkills: true } },
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, "Kullanıcı bulunamadı.");
    }
    console.error("[PATCH /api/admin/users/:id] Rol güncellenemedi:", error);
    return errorResponse(500, "Rol güncellenemedi. Lütfen tekrar deneyin.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const authz = await requireAdminApi("mutate", request);
  if (!authz.ok) return authz.response;

  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!isValidUserId(params.id)) {
    return errorResponse(404, "Kullanıcı bulunamadı.");
  }

  if (params.id === authz.userId) {
    return errorResponse(400, "Kendi hesabınızı silemezsiniz.");
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: params.id },
      select: { id: true, role: true },
    });
    if (!target) return errorResponse(404, "Kullanıcı bulunamadı.");

    if (target.role === "ADMIN") {
      const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
      if (adminCount <= 1) {
        return errorResponse(409, "Son yönetici hesabı silinemez.");
      }
    }

    await prisma.user.delete({ where: { id: params.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return errorResponse(404, "Kullanıcı bulunamadı.");
    }
    console.error("[DELETE /api/admin/users/:id] Kullanıcı silinemedi:", error);
    return errorResponse(500, "Kullanıcı silinemedi. Lütfen tekrar deneyin.");
  }
}
