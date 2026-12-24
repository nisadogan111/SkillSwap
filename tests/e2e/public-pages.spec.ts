import { expect, test, type Page } from "@playwright/test";

// Mobil kontrol: yatay kaydırma çubuğu oluşmamalı.
async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Herkese açık sayfalar", () => {
  test("ana sayfa yüklenir ve giriş/kayıt bağlantıları çalışır", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/SkillSwap/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole("link", { name: "Kayıt ol" }).click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("giriş sayfası formu gösterir", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveTitle(/Giriş yap/);
    await expect(page.getByLabel("E-posta")).toBeVisible();
    await expect(page.getByLabel("Şifre", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Giriş yap" })).toBeEnabled();
    await expectNoHorizontalOverflow(page);
  });

  test("kayıt sayfası formu gösterir", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByLabel("Ad soyad")).toBeVisible();
    await expect(page.getByLabel("Şifre tekrarı")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("olmayan sayfa özel 404 sayfasını gösterir", async ({ page }) => {
    const response = await page.goto("/bu-sayfa-yok-12345");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Sayfa bulunamadı" })).toBeVisible();
    await page.getByRole("link", { name: "Ana sayfaya dön" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("şifre göster/gizle düğmesi çalışır", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("Şifre", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Göster" }).click();
    await expect(password).toHaveAttribute("type", "text");
  });
});
