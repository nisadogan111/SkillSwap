import { expect, test } from "@playwright/test";

test.describe("Kayıt formu — istemci doğrulaması (uç durumlar)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/register");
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
    const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByLabel("Ad soyad").fill("E2E Test");
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Şifre", { exact: true }).fill("e2eTest123");
    await page.getByLabel("Şifre tekrarı").fill("e2eTest123");
    await page.getByRole("button", { name: "Kayıt ol" }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

    // Oturum açıkken giriş sayfası panele yönlendirir.
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
