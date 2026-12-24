import { describe, expect, it, vi } from "vitest";

import { computeMutualSkills } from "@/lib/match-algorithm";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: vi.fn() }));

type Ref = { skillId: string; type: "TEACH" | "LEARN" };
const teach = (skillId: string): Ref => ({ skillId, type: "TEACH" });
const learn = (skillId: string): Ref => ({ skillId, type: "LEARN" });

describe("computeMutualSkills", () => {
  it("karşılıklı örtüşmede eşleşir ve skoru toplar", () => {
    const result = computeMutualSkills(
      [teach("gitar"), teach("piyano"), learn("ingilizce")],
      [learn("gitar"), learn("piyano"), teach("ingilizce")]
    );
    expect(result.isMutual).toBe(true);
    expect(result.score).toBe(3);
    expect(result.skills).toEqual([
      { skillId: "gitar", taughtBy: "REQUESTER" },
      { skillId: "piyano", taughtBy: "REQUESTER" },
      { skillId: "ingilizce", taughtBy: "RECEIVER" },
    ]);
  });

  it("tek yönlü örtüşme eşleşme değildir ve skor 0'dır", () => {
    const result = computeMutualSkills([teach("gitar")], [learn("gitar")]);
    expect(result.isMutual).toBe(false);
    expect(result.score).toBe(0);
  });

  it("her iki taraf da boşsa eşleşme yoktur", () => {
    expect(computeMutualSkills([], [])).toEqual({ isMutual: false, score: 0, skills: [] });
  });

  it("aynı türdeki beceriler (ikisi de TEACH) eşleşme sayılmaz", () => {
    const result = computeMutualSkills([teach("a"), learn("b")], [teach("a"), learn("b")]);
    expect(result.isMutual).toBe(false);
  });

  it("tekrarlanan kayıtlar skoru şişirmez", () => {
    const result = computeMutualSkills(
      [teach("a"), teach("a"), learn("b")],
      [learn("a"), learn("a"), teach("b"), teach("b")]
    );
    expect(result.score).toBe(2);
  });

  it("aynı beceriyi hem bilip hem öğrenmek isteyen kullanıcıyı doğru işler", () => {
    const result = computeMutualSkills(
      [teach("a"), learn("a")],
      [teach("a"), learn("a")]
    );
    expect(result.isMutual).toBe(true);
    expect(result.score).toBe(2);
  });
});
