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

  test("eski kayıt ve giriş yolları kanonik sayfalara yönlenir", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/user/register");
    await expect(page).toHaveURL(/\/register$/);
    await page.goto("/signup");
    await expect(page).toHaveURL(/\/register$/);
    await page.goto("/user/login");
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/signin");
    await expect(page).toHaveURL(/\/login$/);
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

  test("PWA manifest, ikonlar ve service worker sunulur", async ({ request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBeTruthy();
    const body = await manifest.json();
    expect(body.name).toBe("SkillSwap");
    expect(body.display).toBe("standalone");
    expect(body.icons?.length).toBeGreaterThanOrEqual(2);

    const icon = await request.get("/icons/icon-192.png");
    expect(icon.ok()).toBeTruthy();
    expect(icon.headers()["content-type"]).toMatch(/image\/png/);

    const worker = await request.get("/sw.js");
    expect(worker.ok()).toBeTruthy();
    expect(await worker.text()).toContain("skillswap-pwa-v1");
  });
});
