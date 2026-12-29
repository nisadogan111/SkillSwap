import { afterEach, describe, expect, it } from "vitest";

import { resolveAuthUrl } from "@/lib/auth-url";

const ORIGINAL = {
  AUTH_URL: process.env.AUTH_URL,
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  VERCEL_URL: process.env.VERCEL_URL,
  URL: process.env.URL,
  DEPLOY_PRIME_URL: process.env.DEPLOY_PRIME_URL,
  DEPLOY_URL: process.env.DEPLOY_URL,
};

afterEach(() => {
  for (const [key, value] of Object.entries(ORIGINAL)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("resolveAuthUrl", () => {
  it("AUTH_URL değerini sondaki slash olmadan kullanır", () => {
    process.env.AUTH_URL = "https://skill-swap-seven-navy.vercel.app/";
    expect(resolveAuthUrl()).toBe("https://skill-swap-seven-navy.vercel.app");
  });

  it("production Vercel ortamında kanonik adresi üretir", () => {
    delete process.env.AUTH_URL;
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "skill-swap-seven-navy.vercel.app";
    expect(resolveAuthUrl()).toBe("https://skill-swap-seven-navy.vercel.app");
  });

  it("Netlify URL ortam değişkeninden canlı adresi üretir", () => {
    delete process.env.AUTH_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
    process.env.URL = "https://skillswap-demo.netlify.app/";
    expect(resolveAuthUrl()).toBe("https://skillswap-demo.netlify.app");
  });
});
