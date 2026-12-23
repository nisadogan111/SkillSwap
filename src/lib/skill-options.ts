// İstemci bileşenleri de kullandığı için @prisma/client buraya import EDİLMEZ;
// değerler schema.prisma'daki enum'larla birebir aynı tutulmalıdır.

export const SKILL_CATEGORIES = [
  "Yazılım",
  "Tasarım",
  "Yabancı Dil",
  "Müzik",
  "Spor",
  "Sanat",
  "Akademik",
  "Kişisel Gelişim",
  "Diğer",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_TYPES = ["TEACH", "LEARN"] as const;
export type SkillTypeValue = (typeof SKILL_TYPES)[number];

export const SKILL_TYPE_LABELS: Record<SkillTypeValue, string> = {
  TEACH: "Biliyorum",
  LEARN: "Öğrenmek istiyorum",
};

export const SKILL_LEVELS = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "EXPERT",
] as const;
export type SkillLevelValue = (typeof SKILL_LEVELS)[number];

export const SKILL_LEVEL_LABELS: Record<SkillLevelValue, string> = {
  BEGINNER: "Başlangıç",
  INTERMEDIATE: "Orta",
  ADVANCED: "İleri",
  EXPERT: "Uzman",
};

export const SKILL_NAME_MAX_LENGTH = 60;
export const SKILL_DESCRIPTION_MAX_LENGTH = 300;
export const USER_SKILL_NOTES_MAX_LENGTH = 300;
export const MAX_USER_SKILLS = 50;
export const SEARCH_QUERY_MAX_LENGTH = 60;

// Kontrol/görünmez karakterler ve LIKE joker karakterleri (% _ \) aramaya girmez;
// sunucu ve istemci aynı kuralı kullanır ki URL ile input senkron kalsın.
export function sanitizeSearchQuery(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SEARCH_QUERY_MAX_LENGTH)
    .trim();
}

const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
};

// "C++" ve "C#" gibi adlar aynı slug'a düşmesin diye sembolleri yazıya çevirir.
export function slugifySkillName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (char) => TURKISH_CHAR_MAP[char] ?? char)
    .replace(/\+/g, "-plus-")
    .replace(/#/g, "-sharp-")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
