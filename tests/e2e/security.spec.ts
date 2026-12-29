import { expect, test } from "@playwright/test";

test.describe("OWASP A05 — güvenlik başlıkları", () => {
  test("HTML yanıtları güvenlik başlıklarını içerir", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();

    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("object-src 'none'");
    expect(headers["content-security-policy"]).toContain("worker-src 'self'");
    // Sunucu teknolojisi sızdırılmaz.
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("API yanıtları da güvenlik başlıklarını içerir", async ({ request }) => {
    const response = await request.get("/api/skills");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  });

  test("CSP ihlali olmadan sayfa çalışır", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (message) => {
      if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
    });
    await page.goto("/login");
    await page.getByLabel("E-posta").fill("a@b.co");
    expect(violations).toEqual([]);
  });
});

test.describe("OWASP A01 — erişim kontrolü (oturumsuz)", () => {
  for (const path of ["/dashboard", "/dashboard/admin", "/profile", "/skills", "/skills/browse", "/matches", "/messages", "/messages/abc", "/sessions", "/sessions/new", "/points", "/admin"]) {
    test(`${path} → /login'e yönlendirir`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?callbackUrl=/);
      const callbackUrl = new URL(page.url()).searchParams.get("callbackUrl") ?? "";
      expect(callbackUrl).toContain(path);
    });
  }

  const protectedApis: Array<{ method: "get" | "post" | "patch" | "delete"; path: string }> = [
    { method: "get", path: "/api/matches" },
    { method: "get", path: "/api/matches/suggestions" },
    { method: "get", path: "/api/conversations" },
    { method: "get", path: "/api/conversations/abc/messages" },
    { method: "post", path: "/api/conversations/abc/messages" },
    { method: "get", path: "/api/notifications" },
    { method: "get", path: "/api/notifications/unread-count" },
    { method: "get", path: "/api/user-skills" },
    { method: "post", path: "/api/user-skills" },
    { method: "post", path: "/api/skills" },
    { method: "patch", path: "/api/skills/abc" },
    { method: "delete", path: "/api/skills/abc" },
    { method: "patch", path: "/api/users/abc" },
    { method: "get", path: "/api/admin/overview" },
    { method: "get", path: "/api/admin/users" },
    { method: "patch", path: "/api/admin/users/abc" },
    { method: "delete", path: "/api/admin/users/abc" },
    { method: "get", path: "/api/admin/skills" },
    { method: "delete", path: "/api/admin/skills/abc" },
    { method: "get", path: "/api/admin/matches" },
    { method: "get", path: "/api/admin/messages" },
    { method: "get", path: "/api/sessions" },
    { method: "post", path: "/api/sessions" },
    { method: "get", path: "/api/sessions/abc" },
    { method: "patch", path: "/api/sessions/abc" },
    { method: "get", path: "/api/points" },
  ];

  for (const { method, path } of protectedApis) {
    test(`${method.toUpperCase()} ${path} → 401`, async ({ request }) => {
      const response = await request[method](path, { data: {} });
      expect(response.status()).toBe(401);
      const body = await response.json();
      expect(body).toHaveProperty("error");
      // Hata gövdesi yığın izi veya iç ayrıntı sızdırmaz.
      expect(JSON.stringify(body)).not.toMatch(/prisma|stack|node_modules/i);
    });
  }
});

test.describe("OWASP A03 / A07 — girdi ve kimlik doğrulama", () => {
  test("aşırı uzun kullanıcı kimliği 404 döner", async ({ request }) => {
    const response = await request.get(`/api/users/${"x".repeat(500)}`);
    expect(response.status()).toBe(404);
  });

  test("SQL enjeksiyonu denemesi aramayı bozmaz", async ({ request }) => {
    const health = await request.get("/api/health/db").catch(() => null);
    test.skip(!health?.ok(), "Veritabanı bağlı değil.");

    const response = await request.get(
      `/api/skills?q=${encodeURIComponent("' OR 1=1; DROP TABLE \"User\"; --")}`
    );
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.skills)).toBe(true);
  });

  test("geçersiz kategori 400 döner", async ({ request }) => {
    const response = await request.get("/api/skills?category=HACK");
    expect(response.status()).toBe(400);
  });

  test("giriş hatası e-postanın kayıtlı olup olmadığını sızdırmaz", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-posta").fill(`yok-${Date.now()}@example.com`);
    await page.getByLabel("Şifre", { exact: true }).fill("yanlis-sifre-1");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({
          hasText: /E-posta veya şifre hatalı|Çok fazla|Giriş yapılamadı/,
        })
        .first()
    ).toBeVisible({ timeout: 15_000 });
  });

  test("dış callbackUrl ile giriş sayfası başka siteye yönlendirmez", async ({ page }) => {
    await page.goto("/login?callbackUrl=https://evil.com");
    await expect(page).toHaveURL(/^http:\/\/localhost/);
  });
});
