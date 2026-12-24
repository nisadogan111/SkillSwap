import { describe, expect, it } from "vitest";

import {
  BIO_MAX_LENGTH,
  isAllowedAvatarUrl,
  updateProfileSchema,
} from "@/lib/validations/profile";

describe("isAllowedAvatarUrl (OWASP A10 — SSRF)", () => {
  it.each([
    "https://avatars.githubusercontent.com/u/1?v=4",
    "https://i.imgur.com/abc.png",
  ])("izinli host'u kabul eder: %s", (url) => {
    expect(isAllowedAvatarUrl(url)).toBe(true);
  });

  it.each([
    "http://i.imgur.com/abc.png",
    "https://evil.com/a.png",
    "https://i.imgur.com.evil.com/a.png",
    "https://evil.com@i.imgur.com/a.png",
    "https://user:pass@i.imgur.com/a.png",
    "https://169.254.169.254/latest/meta-data",
    "https://localhost/a.png",
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    "//i.imgur.com/a.png",
    "",
    "gecersiz url",
  ])("izinsiz / tehlikeli adresi reddeder: %s", (url) => {
    expect(isAllowedAvatarUrl(url)).toBe(false);
  });
});

describe("updateProfileSchema", () => {
  it("boş string'i null'a çevirir (alanı temizleme)", () => {
    expect(updateProfileSchema.parse({ bio: "", location: "  ", avatarUrl: "" })).toEqual({
      bio: null,
      location: null,
      avatarUrl: null,
    });
  });

  it("boş gövdeyi reddeder", () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
  });

  it.each([
    { email: "yeni@example.com" },
    { passwordHash: "x" },
    { id: "baska-kullanici" },
    { role: "ADMIN" },
  ])("korunan alanları reddeder (mass assignment): %j", (extra) => {
    expect(updateProfileSchema.safeParse({ name: "Ayşe", ...extra }).success).toBe(false);
  });

  it("biyografi sınırını uygular", () => {
    expect(updateProfileSchema.safeParse({ bio: "a".repeat(BIO_MAX_LENGTH) }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ bio: "a".repeat(BIO_MAX_LENGTH + 1) }).success).toBe(false);
  });

  it("izinsiz avatar adresini reddeder", () => {
    expect(updateProfileSchema.safeParse({ avatarUrl: "https://evil.com/x.png" }).success).toBe(false);
  });
});
