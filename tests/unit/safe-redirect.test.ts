import { describe, expect, it } from "vitest";

import { postLoginRedirect, safeRedirect } from "@/lib/safe-redirect";

const FALLBACK = "/dashboard";

describe("safeRedirect (OWASP A01 — açık yönlendirme)", () => {
  it.each([
    ["/profile", "/profile"],
    ["/skills?q=react&page=2", "/skills?q=react&page=2"],
    ["/messages/abc#son", "/messages/abc#son"],
    ["/", "/"],
  ])("site içi yolu korur: %s", (input, expected) => {
    expect(safeRedirect(input)).toBe(expected);
  });

  it.each([
    "https://evil.com",
    "http://evil.com/dashboard",
    "//evil.com",
    "///evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r\n/evil.com",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "dashboard",
    "",
    " /dashboard",
  ])("dış / tehlikeli adresi reddeder: %j", (input) => {
    expect(safeRedirect(input)).toBe(FALLBACK);
  });

  it.each([null, undefined, 42, {}, ["/profile"]])(
    "string olmayan girdiyi reddeder: %j",
    (input) => {
      expect(safeRedirect(input)).toBe(FALLBACK);
    }
  );

  it("aşırı uzun adresi reddeder", () => {
    expect(safeRedirect(`/${"a".repeat(3000)}`)).toBe(FALLBACK);
  });

  it("yol içindeki ../ dizilerini normalize eder ve site dışına çıkamaz", () => {
    expect(safeRedirect("/../../evil.com")).toBe("/evil.com");
  });

  it("özel fallback değerini kullanır", () => {
    expect(safeRedirect("https://evil.com", "/")).toBe("/");
  });
});

describe("postLoginRedirect", () => {
  it("admin için varsayılan hedef /admin olur", () => {
    expect(postLoginRedirect(undefined, "ADMIN")).toBe("/admin");
    expect(postLoginRedirect("/dashboard", "ADMIN")).toBe("/admin");
  });

  it("normal kullanıcı için varsayılan hedef /dashboard kalır", () => {
    expect(postLoginRedirect(undefined, "USER")).toBe("/dashboard");
  });

  it("admin belirli bir iç sayfaya dönebilir", () => {
    expect(postLoginRedirect("/skills", "ADMIN")).toBe("/skills");
  });
});
