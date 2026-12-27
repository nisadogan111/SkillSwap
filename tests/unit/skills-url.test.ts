import { describe, expect, it } from "vitest";

import { buildSkillsHref, getPageItems } from "@/lib/skills-url";

describe("buildSkillsHref", () => {
  it("parametresiz /skills döner", () => {
    expect(buildSkillsHref({})).toBe("/skills");
  });

  it("1. sayfayı URL'e yazmaz", () => {
    expect(buildSkillsHref({ page: 1 })).toBe("/skills");
  });

  it("özel karakterleri kodlar (URL enjeksiyonu yok)", () => {
    const href = buildSkillsHref({ q: "c++ & <script>", page: 2 });
    expect(href).toBe("/skills?q=c%2B%2B+%26+%3Cscript%3E&page=2");
  });

  it("Türkçe kategoriyi kodlar", () => {
    expect(buildSkillsHref({ category: "Yabancı Dil", type: "LEARN" })).toBe(
      "/skills?type=LEARN&category=Yabanc%C4%B1+Dil"
    );
  });

  it("katalog yolunu korur", () => {
    expect(buildSkillsHref({ q: "python" }, "/skills/browse")).toBe(
      "/skills/browse?q=python"
    );
  });
});

describe("getPageItems", () => {
  it("sayfa yoksa boş liste döner", () => {
    expect(getPageItems(1, 0)).toEqual([]);
  });

  it("tek sayfada sadece 1 döner", () => {
    expect(getPageItems(1, 1)).toEqual([1]);
  });

  it("7 ve altı sayfada hepsini gösterir", () => {
    expect(getPageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it.each([
    [1, 12, [1, 2, 3, 4, 5, "ellipsis-end", 12]],
    [6, 12, [1, "ellipsis-start", 5, 6, 7, "ellipsis-end", 12]],
    [12, 12, [1, "ellipsis-start", 8, 9, 10, 11, 12]],
    [4, 12, [1, 2, 3, 4, 5, "ellipsis-end", 12]],
  ])("sayfa %i / %i", (current, total, expected) => {
    expect(getPageItems(current, total)).toEqual(expected);
  });

  it("sınır dışı aktif sayfada bile ilk ve son sayfa görünür", () => {
    const items = getPageItems(999, 20);
    expect(items[0]).toBe(1);
    expect(items[items.length - 1]).toBe(20);
  });

  it("aynı sayfa iki kez yer almaz", () => {
    for (let total = 1; total <= 30; total++) {
      for (let current = 1; current <= total; current++) {
        const pages = getPageItems(current, total).filter((i) => typeof i === "number");
        expect(new Set(pages).size).toBe(pages.length);
        expect(pages).toContain(current);
      }
    }
  });
});
