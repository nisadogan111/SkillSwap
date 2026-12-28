import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "@/lib/validations/auth";

const validRegister = {
  name: "Ayşe Yılmaz",
  email: "ayse@example.com",
  password: "guvenli123",
  confirmPassword: "guvenli123",
};

describe("loginSchema", () => {
  it("e-postayı kırpar ve küçük harfe çevirir", () => {
    const result = loginSchema.parse({ email: "  AYSE@Example.COM ", password: "x" });
    expect(result.email).toBe("ayse@example.com");
  });

  it.each([
    [{ email: "", password: "x" }, "email"],
    [{ email: "gecersiz", password: "x" }, "email"],
    [{ email: "a@b.co", password: "" }, "password"],
    [{ email: "a@b.co", password: "a".repeat(73) }, "password"],
    [{ email: `${"a".repeat(250)}@b.co`, password: "x" }, "email"],
  ])("geçersiz girdiyi reddeder: %j", (input, field) => {
    const result = loginSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors).toHaveProperty(field);
    }
  });

  it("tip karışıklığı saldırılarını reddeder (NoSQL tarzı nesne)", () => {
    expect(loginSchema.safeParse({ email: { $ne: null }, password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: ["x"] }).success).toBe(false);
    expect(loginSchema.safeParse(null).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("geçerli kaydı kabul eder", () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true);
  });

  it("Türkçe harfli şifreyi kabul eder", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      password: "şğüöçı1234",
      confirmPassword: "şğüöçı1234",
    });
    expect(result.success).toBe(true);
  });

  it.each([
    ["kısa", "abc12"],
    ["harfsiz", "12345678"],
    ["rakamsız", "abcdefgh"],
    ["72 bayttan uzun", `a1${"x".repeat(71)}`],
  ])("zayıf şifreyi reddeder: %s", (_label, password) => {
    const result = registerSchema.safeParse({
      ...validRegister,
      password,
      confirmPassword: password,
    });
    expect(result.success).toBe(false);
  });

  it("role alanını reddeder; kayıt ADMIN üretemez", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, role: "ADMIN" }).success
    ).toBe(false);
  });

  it("şifre tekrarı eşleşmezse confirmPassword alanında hata verir", () => {
    const result = registerSchema.safeParse({ ...validRegister, confirmPassword: "farkli123" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toEqual(["Şifreler eşleşmiyor."]);
    }
  });

  it.each([
    ["sadece boşluk", "     "],
    ["tek harf", "A"],
    ["51 karakter", "a".repeat(51)],
  ])("geçersiz adı reddeder: %s", (_label, name) => {
    expect(registerSchema.safeParse({ ...validRegister, name }).success).toBe(false);
  });

  it("tam sınırda (2 ve 50 karakter) adı kabul eder", () => {
    expect(registerSchema.safeParse({ ...validRegister, name: "Al" }).success).toBe(true);
    expect(registerSchema.safeParse({ ...validRegister, name: "a".repeat(50) }).success).toBe(true);
  });
});
