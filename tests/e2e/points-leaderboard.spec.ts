import { expect, test } from "@playwright/test";

type Entry = { rank: number; userId: string; name: string; totalPoints: number };

test.describe("Faz 18 — puan sıralaması", () => {
  test("oturum olmadan sıralama API'si 401 döner", async ({ request }) => {
    const response = await request.get("/api/points/leaderboard");
    expect(response.status()).toBe(401);
  });

  test("puanlar sayfası sıralamayı, eşleşmeler kullanıcı puanını gösterir", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
    const health = await request.get("/api/health/db").catch(() => null);
    test.skip(!health?.ok(), "Veritabanı bağlı değil; sıralama testi atlandı.");

    await page.goto("/login");
    await page.getByLabel("E-posta").fill("ayse@skillswap.dev");
    await page.getByLabel("Şifre", { exact: true }).fill("SkillSwap123!");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

    const api = await page.request.get("/api/points/leaderboard");
    test.skip(api.status() === 404, "POINTS_ENABLED kapalı.");
    expect(api.status()).toBe(200);
    const { items } = (await api.json()) as { items: Entry[] };
    const totals = items.map((item) => item.totalPoints);
    expect(totals).toEqual([...totals].sort((a, b) => b - a));

    const matches = (await (await page.request.get("/api/matches")).json()) as {
      items: Array<{ otherUser: { id: string; points: number } }>;
    };
    expect(matches.items.length).toBeGreaterThan(0);
    for (const { otherUser } of matches.items) {
      const entry = items.find((item) => item.userId === otherUser.id);
      if (entry) expect(otherUser.points).toBe(entry.totalPoints);
    }
    await page.goto("/matches");
    await expect(page.getByRole("article").getByTitle("Toplam puan")).toHaveText(
      matches.items.map((item) => `${item.otherUser.points} puan`),
      { timeout: 20_000 }
    );

    await page.goto("/points");
    const leaderboard = page.getByRole("region", {
      name: "En güvenilir / en yüksek puanlı kullanıcılar",
    });
    await expect(leaderboard).toBeVisible({ timeout: 20_000 });
    await expect(leaderboard.getByRole("listitem")).toHaveCount(items.length);
    if (items.length > 0) {
      const first = leaderboard.getByRole("listitem").first();
      await expect(first).toContainText(items[0].name);
      await expect(first).toContainText(`${items[0].totalPoints} puan`);
    }
  });
});
