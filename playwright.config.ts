import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
// Playwright tarayıcısı indirilemiyorsa sistemdeki tarayıcı kullanılabilir: PW_CHANNEL=msedge veya chrome.
const channel = process.env.PW_CHANNEL || undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "tr-TR",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], channel } },
    // Mobile-first tasarım kontrolü (Tasarım ilkesi).
    { name: "mobile-chrome", use: { ...devices["Pixel 7"], channel } },
  ],
  // E2E_BASE_URL verilmezse üretim derlemesi otomatik başlatılır (önce `npm run build`).
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run start -- -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
