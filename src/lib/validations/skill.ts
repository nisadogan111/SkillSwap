import { z } from "zod";

import {
  SKILL_CATEGORIES,
  SKILL_DESCRIPTION_MAX_LENGTH,
  SKILL_LEVELS,
  SKILL_NAME_MAX_LENGTH,
  SKILL_TYPES,
  USER_SKILL_NOTES_MAX_LENGTH,
  sanitizeSearchQuery,
  slugifySkillName,
} from "@/lib/skill-options";

const categorySchema = z.enum(SKILL_CATEGORIES, {
  errorMap: () => ({ message: "Lütfen listeden bir kategori seçin." }),
});

const skillTypeSchema = z.enum(SKILL_TYPES, {
  errorMap: () => ({
    message: "Etiket 'Biliyorum' veya 'Öğrenmek istiyorum' olmalıdır.",
  }),
});

const skillLevelSchema = z.enum(SKILL_LEVELS, {
  errorMap: () => ({ message: "Lütfen geçerli bir seviye seçin." }),
});

const idSchema = z
  .string({ required_error: "Beceri seçilmelidir." })
  .trim()
  .min(1, "Beceri seçilmelidir.")
  .max(64, "Geçersiz beceri kimliği.");

// Boş string "alanı temizle" anlamına gelir ve veritabanına null olarak yazılır.
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null)
    .nullable();

const skillNameSchema = z
  .string({ required_error: "Beceri adı zorunludur." })
  .trim()
  .min(2, "Beceri adı en az 2 karakter olmalıdır.")
  .max(
    SKILL_NAME_MAX_LENGTH,
    `Beceri adı en fazla ${SKILL_NAME_MAX_LENGTH} karakter olabilir.`
  )
  .refine(
    (value) => slugifySkillName(value).length > 0,
    "Beceri adı en az bir harf veya rakam içermelidir."
  );

export const createSkillSchema = z
  .object({
    name: skillNameSchema,
    category: categorySchema,
    description: optionalText(
      SKILL_DESCRIPTION_MAX_LENGTH,
      `Açıklama en fazla ${SKILL_DESCRIPTION_MAX_LENGTH} karakter olabilir.`
    ).optional(),
  })
  .strict();

export const updateSkillSchema = createSkillSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Güncellenecek en az bir alan gönderilmelidir.",
  });

// Çok uzun arama metni hata yerine kırpılır; böylece diğer filtreler sıfırlanmaz.
const searchQuerySchema = z
  .string()
  .transform((value) => sanitizeSearchQuery(value) || undefined)
  .optional();

export const skillQuerySchema = z.object({
  category: categorySchema.optional(),
  q: searchQuerySchema,
});

export const USER_SKILLS_DEFAULT_LIMIT = 12;
export const USER_SKILLS_MAX_LIMIT = 50;

export const userSkillQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(USER_SKILLS_MAX_LIMIT)
    .default(USER_SKILLS_DEFAULT_LIMIT),
  type: skillTypeSchema.optional(),
  category: categorySchema.optional(),
  q: searchQuerySchema,
});

export type UserSkillQuery = z.infer<typeof userSkillQuerySchema>;

export const createUserSkillSchema = z
  .object({
    skillId: idSchema,
    type: skillTypeSchema,
    level: skillLevelSchema.default("INTERMEDIATE"),
    notes: optionalText(
      USER_SKILL_NOTES_MAX_LENGTH,
      `Not en fazla ${USER_SKILL_NOTES_MAX_LENGTH} karakter olabilir.`
    ).optional(),
  })
  .strict();

export const updateUserSkillSchema = z
  .object({
    type: skillTypeSchema,
    level: skillLevelSchema,
    notes: optionalText(
      USER_SKILL_NOTES_MAX_LENGTH,
      `Not en fazla ${USER_SKILL_NOTES_MAX_LENGTH} karakter olabilir.`
    ),
  })
  .partial()
  // userId, skillId gibi alanlar değiştirilemez.
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Güncellenecek en az bir alan gönderilmelidir.",
  });

export type CreateSkillInput = z.input<typeof createSkillSchema>;
export type CreateUserSkillInput = z.input<typeof createUserSkillSchema>;
export type UpdateUserSkillInput = z.input<typeof updateUserSkillSchema>;
