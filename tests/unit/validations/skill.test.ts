import { describe, expect, it } from "vitest";

import {
  SEARCH_QUERY_MAX_LENGTH,
  sanitizeSearchQuery,
  slugifySkillName,
} from "@/lib/skill-options";
import {
  createSkillSchema,
  createUserSkillSchema,
  skillQuerySchema,
  updateSkillSchema,
  updateUserSkillSchema,
  userSkillQuerySchema,
} from "@/lib/validations/skill";

describe("slugifySkillName", () => {
  it.each([
    ["Gitar Çalma", "gitar-calma"],
    ["İngilizce", "ingilizce"],
    ["Işık Tasarımı", "isik-tasarimi"],
    ["  React.js  ", "react-js"],
    ["Café", "cafe"],
  ])("%s → %s", (input, expected) => {
    expect(slugifySkillName(input)).toBe(expected);
  });

  it("C, C++ ve C# farklı slug'lara düşer", () => {
    const slugs = new Set(["C", "C++", "C#"].map(slugifySkillName));
    expect(slugs.size).toBe(3);
  });

  it("sadece sembol içeren ada boş slug verir", () => {
    expect(slugifySkillName("!!! ???")).toBe("");
  });
});

describe("sanitizeSearchQuery", () => {
  it("LIKE joker karakterlerini etkisizleştirir", () => {
    expect(sanitizeSearchQuery("100%_\\")).toBe("100");
    expect(sanitizeSearchQuery("%")).toBe("");
  });

  it("kontrol / görünmez karakterleri ve fazla boşlukları temizler", () => {
    expect(sanitizeSearchQuery("  re\u0000act \u200B  js ")).toBe("re act js");
  });

  it("uzun aramayı kırpar", () => {
    expect(sanitizeSearchQuery("a".repeat(500)).length).toBe(SEARCH_QUERY_MAX_LENGTH);
  });

  it("tam genişlikli karakterleri NFKC ile normalize eder", () => {
    expect(sanitizeSearchQuery("ｒｅａｃｔ")).toBe("react");
  });
});

describe("createSkillSchema", () => {
  const valid = { name: "React", category: "Yazılım" };

  it("geçerli beceriyi kabul eder ve boş açıklamayı null yapar", () => {
    expect(createSkillSchema.parse({ ...valid, description: "  " })).toEqual({
      ...valid,
      description: null,
    });
  });

  it.each([
    [{ ...valid, category: "Hacking" }],
    [{ ...valid, name: "!!" }],
    [{ ...valid, name: "a" }],
    [{ ...valid, name: "a".repeat(61) }],
    [{ ...valid, createdById: "baskasi" }],
    [{ category: "Yazılım" }],
  ])("geçersiz girdiyi reddeder: %j", (input) => {
    expect(createSkillSchema.safeParse(input).success).toBe(false);
  });
});

describe("updateSkillSchema / updateUserSkillSchema", () => {
  it("boş güncellemeyi reddeder", () => {
    expect(updateSkillSchema.safeParse({}).success).toBe(false);
    expect(updateUserSkillSchema.safeParse({}).success).toBe(false);
  });

  it("değiştirilemez alanları reddeder", () => {
    expect(updateUserSkillSchema.safeParse({ userId: "x" }).success).toBe(false);
    expect(updateUserSkillSchema.safeParse({ skillId: "x", level: "EXPERT" }).success).toBe(false);
  });
});

describe("createUserSkillSchema", () => {
  it("seviye verilmezse INTERMEDIATE varsayar", () => {
    expect(createUserSkillSchema.parse({ skillId: "s1", type: "TEACH" }).level).toBe("INTERMEDIATE");
  });

  it("geçersiz tür / seviyeyi reddeder", () => {
    expect(createUserSkillSchema.safeParse({ skillId: "s1", type: "SELL" }).success).toBe(false);
    expect(createUserSkillSchema.safeParse({ skillId: "s1", type: "LEARN", level: "GOD" }).success).toBe(false);
  });
});

describe("sorgu şemaları", () => {
  it("sadece joker karakterlerden oluşan aramayı yok sayar", () => {
    expect(skillQuerySchema.parse({ q: "%%%" }).q).toBeUndefined();
  });

  it.each([
    [{ page: "0" }],
    [{ page: "-1" }],
    [{ limit: "51" }],
    [{ limit: "abc" }],
  ])("geçersiz sayfalamayı reddeder: %j", (input) => {
    expect(userSkillQuerySchema.safeParse(input).success).toBe(false);
  });

  it("sayısal string'leri sayıya çevirir", () => {
    expect(userSkillQuerySchema.parse({ page: "3", limit: "50" })).toMatchObject({ page: 3, limit: 50 });
  });
});
