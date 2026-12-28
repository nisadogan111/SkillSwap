import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET as getOverview } from "@/app/api/admin/overview/route";
import { GET as getUsers } from "@/app/api/admin/users/route";
import {
  DELETE as deleteUser,
  PATCH as patchUserRole,
} from "@/app/api/admin/users/[id]/route";
import { DELETE as deleteSkill } from "@/app/api/admin/skills/[id]/route";
import { GET as getSkills } from "@/app/api/admin/skills/route";
import { GET as getMatches } from "@/app/api/admin/matches/route";
import { GET as getMessages } from "@/app/api/admin/messages/route";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  prisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    skill: { count: vi.fn() },
    userSkill: { count: vi.fn(), findMany: vi.fn(), delete: vi.fn() },
    match: { count: vi.fn(), findMany: vi.fn() },
    message: { count: vi.fn(), findMany: vi.fn() },
  },
}));

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T) => fn,
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("next/headers", () => ({
  headers: () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

let userCounter = 0;

function loginAs(id = `admin-${++userCounter}`) {
  mocks.auth.mockResolvedValue({ user: { id } });
  return id;
}

function logout() {
  mocks.auth.mockResolvedValue(null);
}

function asAdmin() {
  mocks.prisma.user.findUnique.mockResolvedValue({ role: "ADMIN" });
}

function asUser() {
  mocks.prisma.user.findUnique.mockResolvedValue({ role: "USER" });
}

const json = (body: unknown, method = "PATCH") =>
  new Request("http://localhost/api/admin/users/u2", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const ctx = (id: string) => ({ params: { id } });

const adminGet = (path: string, extraHeaders?: HeadersInit) =>
  new Request(`http://localhost${path}`, { headers: extraHeaders });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("admin API yetkisi", () => {
  const readers = [
    ["GET /api/admin/overview", getOverview],
    ["GET /api/admin/users", getUsers],
    ["GET /api/admin/skills", getSkills],
    ["GET /api/admin/matches", getMatches],
    ["GET /api/admin/messages", getMessages],
  ] as const;

  it.each(readers)("%s oturum yoksa 401", async (_name, handler) => {
    logout();
    expect((await handler(adminGet("/api/admin"))).status).toBe(401);
  });

  it.each(readers)("%s normal kullanıcıda 403", async (_name, handler) => {
    loginAs("user-1");
    asUser();
    expect((await handler(adminGet("/api/admin"))).status).toBe(403);
  });

  it.each(readers)("%s x-middleware-subrequest başlığını reddeder", async (_name, handler) => {
    loginAs("admin-bypass");
    asAdmin();
    const response = await handler(
      adminGet("/api/admin", { "x-middleware-subrequest": "middleware" })
    );
    expect(response.status).toBe(403);
  });

  it("PATCH /api/admin/users/:id normal kullanıcıda 403", async () => {
    loginAs("user-1");
    asUser();
    const response = await patchUserRole(json({ role: "ADMIN" }), ctx("u2"));
    expect(response.status).toBe(403);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it("DELETE /api/admin/users/:id oturum yoksa 401", async () => {
    logout();
    const response = await deleteUser(
      new Request("http://localhost/api/admin/users/u2", { method: "DELETE" }),
      ctx("u2")
    );
    expect(response.status).toBe(401);
  });

  it("DELETE /api/admin/skills/:id normal kullanıcıda 403", async () => {
    loginAs("user-1");
    asUser();
    const response = await deleteSkill(
      new Request("http://localhost/api/admin/skills/s1", { method: "DELETE" }),
      ctx("s1")
    );
    expect(response.status).toBe(403);
    expect(mocks.prisma.userSkill.delete).not.toHaveBeenCalled();
  });
});

describe("admin API işlemleri", () => {
  it("admin sistem genelindeki özeti okuyabilir", async () => {
    loginAs("admin-ok");
    asAdmin();
    mocks.prisma.user.count.mockImplementation(async (args?: { where?: { role?: string } }) =>
      args?.where?.role === "ADMIN" ? 1 : 19
    );
    mocks.prisma.userSkill.count.mockResolvedValue(24);
    mocks.prisma.match.count.mockResolvedValue(10);
    mocks.prisma.message.count.mockResolvedValue(8);
    mocks.prisma.user.findMany.mockResolvedValue([]);
    mocks.prisma.userSkill.findMany.mockResolvedValue([]);
    mocks.prisma.match.findMany.mockResolvedValue([]);
    mocks.prisma.message.findMany.mockResolvedValue([]);

    const response = await getOverview(adminGet("/api/admin/overview"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      stats: { users: 19, skills: 24, matches: 10, messages: 8, admins: 1 },
    });
  });

  it("admin başka kullanıcının rolünü güncelleyebilir", async () => {
    const adminId = loginAs("admin-role");
    mocks.prisma.user.findUnique
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ id: "u2", role: "USER" });
    mocks.prisma.user.update.mockResolvedValue({
      id: "u2",
      name: "Ayşe",
      email: "ayse@skillswap.dev",
      role: "ADMIN",
      createdAt: new Date(),
      _count: { userSkills: 2 },
    });

    const response = await patchUserRole(json({ role: "ADMIN" }), ctx("u2"));
    expect(response.status).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "u2" },
        data: { role: "ADMIN" },
      })
    );
    expect(adminId).toBe("admin-role");
  });

  it("admin kendi rolünü değiştiremez", async () => {
    const adminId = loginAs("admin-self");
    asAdmin();
    const response = await patchUserRole(json({ role: "USER" }), ctx(adminId));
    expect(response.status).toBe(400);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it("admin kullanıcı silebilir", async () => {
    loginAs("admin-del");
    mocks.prisma.user.findUnique
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ id: "u2", role: "USER" });
    mocks.prisma.user.delete.mockResolvedValue({});

    const response = await deleteUser(
      new Request("http://localhost/api/admin/users/u2", { method: "DELETE" }),
      ctx("u2")
    );
    expect(response.status).toBe(204);
    expect(mocks.prisma.user.delete).toHaveBeenCalledWith({ where: { id: "u2" } });
  });
});
