import { describe, expect, it } from "vitest";

import { encodeCursor } from "@/lib/pagination";
import {
  MESSAGE_MAX_LENGTH,
  createConversationSchema,
  messagesQuerySchema,
  sanitizeMessageContent,
  sendMessageSchema,
} from "@/lib/validations/message";

describe("sanitizeMessageContent (OWASP A03 — XSS savunma katmanı)", () => {
  it.each([
    ["<script>alert(1)</script>merhaba", "alert(1)merhaba"],
    ['<img src=x onerror="alert(1)">selam', "selam"],
    ["<a href='javascript:alert(1)'>tıkla</a>", "tıkla"],
    ["<!-- gizli -->görünür", "görünür"],
    ["<svg/onload=alert(1)>", ""],
    ["<img/src/onerror=alert(1)>a", "a"],
    ["satır<br/>sonu", "satırsonu"],
    ["<SCRIPT>x</SCRIPT>", "x"],
  ])("HTML etiketlerini ayıklar: %j", (input, expected) => {
    expect(sanitizeMessageContent(input)).toBe(expected);
  });

  it("etiket olmayan < ve > karakterlerine dokunmaz", () => {
    expect(sanitizeMessageContent("3 < 5 > 2")).toBe("3 < 5 > 2");
    expect(sanitizeMessageContent("x<5 ve y>3")).toBe("x<5 ve y>3");
    expect(sanitizeMessageContent("a<b")).toBe("a<b");
    expect(sanitizeMessageContent("<3 seni seviyorum")).toBe("<3 seni seviyorum");
  });

  it("kontrol ve görünmez / yön değiştiren karakterleri siler", () => {
    expect(sanitizeMessageContent("a\u0000b\u0007c")).toBe("abc");
    expect(sanitizeMessageContent("evil\u202Etxt.exe")).toBe("eviltxt.exe");
    expect(sanitizeMessageContent("\uFEFFsel\u200Bam")).toBe("selam");
  });

  it("emoji ZWJ dizilerini korur", () => {
    const family = "👨\u200D👩\u200D👧";
    expect(sanitizeMessageContent(family)).toBe(family);
  });

  it("satır sonlarını normalize eder ve fazla boş satırları daraltır", () => {
    expect(sanitizeMessageContent("a\r\nb\rc")).toBe("a\nb\nc");
    expect(sanitizeMessageContent("a\n\n\n\n\nb")).toBe("a\n\nb");
    expect(sanitizeMessageContent("a   \nb")).toBe("a\nb");
  });

  it("Unicode'u NFC'ye normalize eder", () => {
    const decomposed = "s\u0327"; // s + birleşik çengel
    expect(sanitizeMessageContent(decomposed)).toBe("ş");
  });
});

describe("sendMessageSchema", () => {
  it("geçerli mesajı temizleyerek kabul eder", () => {
    expect(sendMessageSchema.parse({ content: "  Merhaba!  " })).toEqual({ content: "Merhaba!" });
  });

  it.each([
    ["boş", ""],
    ["sadece boşluk", "   \n\t  "],
    ["sadece HTML", "<b></b><i></i>"],
    ["sadece görünmez karakter", "\u200B\u200B"],
  ])("temizlik sonrası boş kalan mesajı reddeder: %s", (_label, content) => {
    expect(sendMessageSchema.safeParse({ content }).success).toBe(false);
  });

  it("tam sınırda mesajı kabul eder, bir fazlasını reddeder", () => {
    expect(sendMessageSchema.safeParse({ content: "a".repeat(MESSAGE_MAX_LENGTH) }).success).toBe(true);
    expect(sendMessageSchema.safeParse({ content: "a".repeat(MESSAGE_MAX_LENGTH + 1) }).success).toBe(false);
  });

  it("aşırı büyük gövdeyi temizleme öncesi reddeder", () => {
    expect(sendMessageSchema.safeParse({ content: "<b>".repeat(MESSAGE_MAX_LENGTH * 2) }).success).toBe(false);
  });

  it("bilinmeyen alanları reddeder (mass assignment)", () => {
    expect(sendMessageSchema.safeParse({ content: "selam", senderId: "baskasi" }).success).toBe(false);
  });

  it("string olmayan içeriği reddeder", () => {
    expect(sendMessageSchema.safeParse({ content: 123 }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ content: null }).success).toBe(false);
  });
});

describe("messagesQuerySchema", () => {
  const cursor = encodeCursor({ at: new Date("2026-12-24T00:00:00Z"), id: "msg_1" });

  it("varsayılan limiti uygular", () => {
    expect(messagesQuerySchema.parse({}).limit).toBe(30);
  });

  it.each(["0", "-5", "abc", "1000", "1.5"])("geçersiz limiti varsayılana düşürür: %s", (limit) => {
    expect(messagesQuerySchema.parse({ limit }).limit).toBe(30);
  });

  it("geçerli cursor'ı çözer", () => {
    const result = messagesQuerySchema.parse({ cursor });
    expect(result.cursor).toEqual({ at: new Date("2026-12-24T00:00:00Z"), id: "msg_1" });
  });

  it("bozuk cursor'ı sessizce yutmaz, reddeder", () => {
    expect(messagesQuerySchema.safeParse({ cursor: "bozuk!!" }).success).toBe(false);
  });

  it("cursor ve after birlikte kullanılamaz", () => {
    expect(messagesQuerySchema.safeParse({ cursor, after: cursor }).success).toBe(false);
  });
});

describe("createConversationSchema", () => {
  it("bilinmeyen alanları ve aşırı uzun kimliği reddeder", () => {
    expect(createConversationSchema.safeParse({ matchId: "m1", extra: 1 }).success).toBe(false);
    expect(createConversationSchema.safeParse({ matchId: "x".repeat(65) }).success).toBe(false);
    expect(createConversationSchema.safeParse({ matchId: "   " }).success).toBe(false);
  });
});
