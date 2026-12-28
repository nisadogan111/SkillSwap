import { expect, test } from "@playwright/test";

test.describe("Kayıt formu — istemci doğrulaması (uç durumlar)", () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/register");
    await expect(page.getByRole("button", { name: "Kayıt ol" })).toBeEnabled();
  });

  test("boş form gönderilince alan hataları gösterilir", async ({ page }) => {
    await page.getByRole("button", { name: "Kayıt ol" }).click();
    await expect(page.getByText("Ad soyad en az 2 karakter olmalıdır.")).toBeVisible();
    await expect(page.locator("#email-error")).toBeVisible();
    await expect(page.getByLabel("Ad soyad")).toHaveAttribute("aria-invalid", "true");
  });

  test("şifreler eşleşmezse hata gösterilir", async ({ page }) => {
    await page.getByLabel("Ad soyad").fill("Test Kullanıcı");
    await page.getByLabel("E-posta").fill("test@example.com");
    await page.getByLabel("Şifre", { exact: true }).fill("guvenli123");
    await page.getByLabel("Şifre tekrarı").fill("baska456");
    await page.getByRole("button", { name: "Kayıt ol" }).click();
    await expect(page.getByText("Şifreler eşleşmiyor.")).toBeVisible();
  });

  test("zayıf şifre reddedilir", async ({ page }) => {
    await page.getByLabel("Ad soyad").fill("Test Kullanıcı");
    await page.getByLabel("E-posta").fill("test@example.com");
    await page.getByLabel("Şifre", { exact: true }).fill("12345678");
    await page.getByLabel("Şifre tekrarı").fill("12345678");
    await page.getByRole("button", { name: "Kayıt ol" }).click();
    await expect(page.getByText("Şifre en az bir harf içermelidir.")).toBeVisible();
  });

  test("XSS içeren ad metin olarak kalır, çalıştırılmaz", async ({ page }) => {
    let dialogOpened = false;
    page.on("dialog", (dialog) => {
      dialogOpened = true;
      void dialog.dismiss();
    });
    await page.getByLabel("Ad soyad").fill('<img src=x onerror="alert(1)">');
    await page.getByRole("button", { name: "Kayıt ol" }).click();
    expect(dialogOpened).toBe(false);
  });
});

// Veritabanı gerektirir; bağlantı yoksa atlanır.
test.describe("Uçtan uca oturum akışı", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ request }) => {
    const health = await request.get("/api/health/db").catch(() => null);
    test.skip(!health?.ok(), "Veritabanı bağlı değil; oturum akışı testleri atlandı.");
  });

  test("kayıt ol → panel → çıkış → korumalı sayfa kilitli", async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByLabel("Ad soyad").fill("E2E Test");
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Şifre", { exact: true }).fill("e2eTest123");
    await page.getByLabel("Şifre tekrarı").fill("e2eTest123");
    await page.getByRole("button", { name: "Kayıt ol" }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

    // Oturum açıkken giriş sayfası panele yönlendirir.
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard/);

    const menuButton = page.getByRole("button", { name: "Menüyü aç" });
    if (await menuButton.isVisible()) {
      await menuButton.click();
    }
    await page.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("admin girişi yönetim paneline gider ve sistem istatistiklerini gösterir", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto("/login");
    await page.getByLabel("E-posta").fill("admin@skillswap.dev");
    await page.getByLabel("Şifre", { exact: true }).fill("SkillSwap123!");
    await page.getByRole("button", { name: "Giriş yap" }).click();

    await expect(page).toHaveURL(/\/admin/, { timeout: 30_000 });
    await expect(
      page.getByRole("heading", { name: "Yönetici Kontrol Paneli" })
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Toplam Kullanıcı")).toBeVisible();
    await expect(page.getByText("Toplam Mesaj")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Kullanıcılar" })).toBeVisible();

    const yonetimLink = page.getByRole("link", { name: "Yönetim" });
    if (!(await yonetimLink.isVisible())) {
      await page.getByRole("button", { name: "Menüyü aç" }).click();
    }
    await expect(yonetimLink).toBeVisible();

    const overview = await page.request.get("/api/admin/overview");
    expect(overview.status()).toBe(200);

    const bypass = await page.request.get("/api/admin/overview", {
      headers: { "x-middleware-subrequest": "middleware" },
    });
    expect(bypass.status()).toBe(403);
  });

  test("normal kullanıcı /admin sayfasında 404 görür", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/login");
    await page.getByLabel("E-posta").fill("ayse@skillswap.dev");
    await page.getByLabel("Şifre", { exact: true }).fill("SkillSwap123!");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Yönetim" })).toHaveCount(0);

    const response = await page.goto("/admin");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Sayfa bulunamadı" })).toBeVisible();

    const deniedApi = await page.request.get("/api/admin/overview");
    expect(deniedApi.status()).toBe(403);

    const dashboardAdmin = await page.goto("/dashboard/admin");
    expect(dashboardAdmin?.status()).toBe(404);
  });
});
