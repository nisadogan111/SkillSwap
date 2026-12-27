import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  assertSameOrigin,
  errorResponse,
  rateLimitResponse,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/api";

const jsonRequest = (body: string, contentType = "application/json") =>
  new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": contentType },
    body,
  });

describe("readJsonBody", () => {
  it("geçerli JSON'u okur", async () => {
    const result = await readJsonBody(jsonRequest('{"a":1}'));
    expect(result).toEqual({ ok: true, body: { a: 1 } });
  });

  it("charset içeren content-type'ı kabul eder", async () => {
    const result = await readJsonBody(jsonRequest("{}", "application/json; charset=utf-8"));
    expect(result.ok).toBe(true);
  });

  it("JSON olmayan content-type'ı 415 ile reddeder (CSRF form gönderimi)", async () => {
    const result = await readJsonBody(jsonRequest("a=1", "application/x-www-form-urlencoded"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(415);
  });

  it("content-type yoksa 415 döner", async () => {
    const request = new Request("http://localhost/api/test", { method: "POST", body: "{}" });
    request.headers.delete("content-type");
    const result = await readJsonBody(request);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(415);
  });

  it.each(["", "{", "{'a':1}", "undefined"])("bozuk JSON'u 400 ile reddeder: %j", async (body) => {
    const result = await readJsonBody(jsonRequest(body));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });
});

describe("hata yanıtları", () => {
  it("errorResponse durum kodu ve gövde üretir", async () => {
    const response = errorResponse(404, "Bulunamadı");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Bulunamadı" });
  });

  it("rateLimitResponse Retry-After başlığı ekler", () => {
    const response = rateLimitResponse(42);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
  });

  it("validationErrorResponse alan hatalarını döner, iç yığın izi sızdırmaz", async () => {
    const parsed = z.object({ name: z.string().min(2, "Kısa") }).safeParse({ name: "a" });
    if (parsed.success) throw new Error("beklenmedik");
    const response = validationErrorResponse(parsed.error);
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.fieldErrors).toEqual({ name: ["Kısa"] });
    expect(JSON.stringify(body)).not.toMatch(/stack|at Object/);
  });
});

describe("assertSameOrigin", () => {
  it("Origin yoksa isteği geçirir (JSON Content-Type koruması kalır)", () => {
    const request = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { host: "localhost:3000" },
    });
    expect(assertSameOrigin(request)).toBeNull();
  });

  it("aynı kökenden gelen Origin'i kabul eder", () => {
    const request = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    expect(assertSameOrigin(request)).toBeNull();
  });

  it("yabancı Origin'i 403 ile reddeder", async () => {
    const request = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    const response = assertSameOrigin(request);
    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: "Geçersiz istek kaynağı.",
    });
  });
});
