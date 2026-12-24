import { beforeEach, describe, expect, it, vi } from "vitest";

import { PATCH as patchMatch, GET as getMatch } from "@/app/api/matches/[id]/route";
import { POST as postMessage } from "@/app/api/conversations/[id]/messages/route";
import { DELETE as deleteSkill, PATCH as patchSkill } from "@/app/api/skills/[id]/route";
import { GET as getUser, PATCH as patchUser } from "@/app/api/users/[id]/route";
import { POST as postUserSkill } from "@/app/api/user-skills/route";

// OWASP A01 (Bozuk Erişim Kontrolü): oturum ve veritabanı sahte; yalnızca yetki mantığı test edilir.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  prisma: {
    user: { update: vi.fn(), findUnique: vi.fn() },
    skill: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    userSkill: { count: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
  getMatchForParticipant: vi.fn(),
  respondToMatch: vi.fn(),
  sendMessage: vi.fn(),
}));

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T) => fn,
}));
vi.mock("@/auth", () => ({ auth: mocks.auth, unstable_update: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: vi.fn() }));
vi.mock("@/lib/matches", () => ({
  getMatchForParticipant: mocks.getMatchForParticipant,
  respondToMatch: mocks.respondToMatch,
}));
vi.mock("@/lib/messages", () => ({
  listMessages: vi.fn(),
  sendMessage: mocks.sendMessage,
}));

let userCounter = 0;
// Her test farklı kullanıcı kullanır ki bellek içi rate limit testleri birbirini etkilemesin.
function loginAs(id = `user-${++userCounter}`) {
  mocks.auth.mockResolvedValue({ user: { id } });
  return id;
}

function logout() {
  mocks.auth.mockResolvedValue(null);
}

const json = (body: unknown, method = "PATCH") =>
  new Request("http://localhost/api/test", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const ctx = (id: string) => ({ params: { id } });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("PATCH /api/users/:id", () => {
  it("oturum yoksa 401", async () => {
    logout();
    const response = await patchUser(json({ name: "Ayşe" }), ctx("u1"));
    expect(response.status).toBe(401);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it("başka kullanıcının profilini düzenlemeye çalışınca 403 (IDOR)", async () => {
    loginAs("saldirgan");
    const response = await patchUser(json({ name: "Hacklendi" }), ctx("kurban"));
    expect(response.status).toBe(403);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it("e-posta gibi korunan alanları 400 ile reddeder", async () => {
    const id = loginAs();
    const response = await patchUser(json({ email: "yeni@example.com" }), ctx(id));
    expect(response.status).toBe(400);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it("JSON olmayan gövdeyi 415 ile reddeder", async () => {
    const id = loginAs();
    const request = new Request("http://localhost/api/test", {
      method: "PATCH",
      headers: { "content-type": "text/plain" },
      body: "name=Ayşe",
    });
    expect((await patchUser(request, ctx(id))).status).toBe(415);
  });

  it("kendi profilinde yalnızca kendi kaydını günceller", async () => {
    const id = loginAs();
    mocks.prisma.user.update.mockResolvedValue({ id, name: "Ayşe" });
    const response = await patchUser(json({ name: "Ayşe" }), ctx(id));
    expect(response.status).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id }, data: { name: "Ayşe" } })
    );
  });

  it("20 güncellemeden sonra 429 ve Retry-After döner", async () => {
    const id = loginAs();
    mocks.prisma.user.update.mockResolvedValue({ id });
    for (let i = 0; i < 20; i++) {
      await patchUser(json({ name: "Ayşe" }), ctx(id));
    }
    const response = await patchUser(json({ name: "Ayşe" }), ctx(id));
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBeTruthy();
  });
});

describe("GET /api/users/:id", () => {
  const getReq = (ip: string) =>
    new Request("http://localhost/api/users/u1", { headers: { "x-forwarded-for": ip } });

  it("aşırı uzun kimlikte veritabanına gitmeden 404", async () => {
    const response = await getUser(getReq("10.0.0.1"), ctx("x".repeat(65)));
    expect(response.status).toBe(404);
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("herkese açık profil sorgusu e-posta / şifre seçmez", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ id: "u1", name: "Ayşe" });
    await getUser(getReq("10.0.0.2"), ctx("u1"));
    const { select } = mocks.prisma.user.findUnique.mock.calls[0][0];
    expect(select).not.toHaveProperty("email");
    expect(select).not.toHaveProperty("passwordHash");
  });

  it("IP başına 300 istekten sonra 429", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue(null);
    for (let i = 0; i < 300; i++) await getUser(getReq("10.0.0.3"), ctx("u1"));
    expect((await getUser(getReq("10.0.0.3"), ctx("u1"))).status).toBe(429);
    expect((await getUser(getReq("10.0.0.4"), ctx("u1"))).status).toBe(404);
  });
});

describe("PATCH / DELETE /api/skills/:id", () => {
  it("oturum yoksa 401", async () => {
    logout();
    expect((await deleteSkill(new Request("http://localhost"), ctx("s1"))).status).toBe(401);
  });

  it("başkasının eklediği beceriyi silmeye çalışınca 403", async () => {
    loginAs();
    mocks.prisma.skill.findUnique.mockResolvedValue({ createdById: "baskasi" });
    const response = await deleteSkill(new Request("http://localhost"), ctx("s1"));
    expect(response.status).toBe(403);
    expect(mocks.prisma.skill.delete).not.toHaveBeenCalled();
  });

  it("başka kullanıcıların da kullandığı beceride 409", async () => {
    const id = loginAs();
    mocks.prisma.skill.findUnique.mockResolvedValue({ createdById: id });
    mocks.prisma.userSkill.count.mockResolvedValue(2);
    const response = await patchSkill(json({ name: "Yeni Ad" }), ctx("s1"));
    expect(response.status).toBe(409);
    expect(mocks.prisma.skill.update).not.toHaveBeenCalled();
  });

  it("olmayan beceride 404", async () => {
    loginAs();
    mocks.prisma.skill.findUnique.mockResolvedValue(null);
    expect((await deleteSkill(new Request("http://localhost"), ctx("yok"))).status).toBe(404);
  });

  it("sahibi silerken sorgu createdById ile de kısıtlanır", async () => {
    const id = loginAs();
    mocks.prisma.skill.findUnique.mockResolvedValue({ createdById: id });
    mocks.prisma.userSkill.count.mockResolvedValue(0);
    mocks.prisma.skill.delete.mockResolvedValue({});
    const response = await deleteSkill(new Request("http://localhost"), ctx("s1"));
    expect(response.status).toBe(204);
    expect(mocks.prisma.skill.delete).toHaveBeenCalledWith({
      where: { id: "s1", createdById: id },
    });
  });
});

describe("/api/matches/:id", () => {
  it("üçüncü kişi eşleşmeyi göremez (403 yerine 404, varlık sızmaz)", async () => {
    loginAs();
    mocks.getMatchForParticipant.mockResolvedValue(null);
    const response = await getMatch(new Request("http://localhost"), ctx("m1"));
    expect(response.status).toBe(404);
  });

  it("isteği gönderen kişi kendi isteğini kabul edemez (403)", async () => {
    loginAs();
    mocks.respondToMatch.mockResolvedValue({ ok: false, reason: "FORBIDDEN" });
    const response = await patchMatch(json({ action: "ACCEPT" }), ctx("m1"));
    expect(response.status).toBe(403);
  });

  it("zaten yanıtlanmış isteğe ikinci yanıt 409 döner (yarış durumu)", async () => {
    loginAs();
    mocks.respondToMatch.mockResolvedValue({ ok: false, reason: "NOT_PENDING", status: "ACCEPTED" });
    const response = await patchMatch(json({ action: "REJECT" }), ctx("m1"));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ status: "ACCEPTED" });
  });

  it("geçersiz işlemde 400 ve veritabanına gidilmez", async () => {
    loginAs();
    const response = await patchMatch(json({ action: "DELETE" }), ctx("m1"));
    expect(response.status).toBe(400);
    expect(mocks.respondToMatch).not.toHaveBeenCalled();
  });
});

describe("POST /api/conversations/:id/messages", () => {
  it("oturum yoksa 401", async () => {
    logout();
    expect((await postMessage(json({ content: "selam" }, "POST"), ctx("c1"))).status).toBe(401);
  });

  it("katılımcı olmayan kullanıcı 404 alır", async () => {
    loginAs();
    mocks.sendMessage.mockResolvedValue({ ok: false, reason: "NOT_FOUND" });
    expect((await postMessage(json({ content: "selam" }, "POST"), ctx("c1"))).status).toBe(404);
  });

  it("kabul edilmemiş eşleşmede mesaj gönderilemez (403)", async () => {
    loginAs();
    mocks.sendMessage.mockResolvedValue({ ok: false, reason: "CLOSED" });
    expect((await postMessage(json({ content: "selam" }, "POST"), ctx("c1"))).status).toBe(403);
  });

  it("XSS içeriği temizlenmiş olarak kaydedilir", async () => {
    const id = loginAs();
    mocks.sendMessage.mockResolvedValue({ ok: true, message: {} });
    await postMessage(json({ content: "<script>x</script>selam" }, "POST"), ctx("c1"));
    expect(mocks.sendMessage).toHaveBeenCalledWith("c1", id, "xselam");
  });

  it("dakikada 30 mesajdan sonra 429 (spam koruması)", async () => {
    loginAs();
    mocks.sendMessage.mockResolvedValue({ ok: true, message: {} });
    for (let i = 0; i < 30; i++) await postMessage(json({ content: "spam" }, "POST"), ctx("c1"));
    expect((await postMessage(json({ content: "spam" }, "POST"), ctx("c1"))).status).toBe(429);
  });
});

describe("POST /api/user-skills", () => {
  it("oturum yoksa 401", async () => {
    logout();
    const response = await postUserSkill(json({ skillId: "s1", type: "TEACH" }, "POST"));
    expect(response.status).toBe(401);
  });

  it("başka kullanıcı adına beceri eklemeye çalışmak 400 (userId alanı reddedilir)", async () => {
    loginAs();
    const response = await postUserSkill(
      json({ skillId: "s1", type: "TEACH", userId: "kurban" }, "POST")
    );
    expect(response.status).toBe(400);
  });
});
