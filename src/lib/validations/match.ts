import { z } from "zod";

export const MATCH_SUGGESTIONS_DEFAULT_LIMIT = 12;
export const MATCH_SUGGESTIONS_MAX_LIMIT = 30;

export const createMatchSchema = z.object({
  receiverId: z
    .string({ required_error: "Alıcı kullanıcı belirtilmelidir." })
    .trim()
    .min(1, "Alıcı kullanıcı belirtilmelidir.")
    .max(64, "Geçersiz kullanıcı kimliği."),
  note: z
    .string()
    .trim()
    .max(300, "Takas notu en fazla 300 karakter olabilir.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export type CreateMatchInput = z.infer<typeof createMatchSchema>;

export const matchSuggestionsQuerySchema = z.object({
  limit: z.coerce
    .number({ invalid_type_error: "limit bir sayı olmalıdır." })
    .int("limit tam sayı olmalıdır.")
    .min(1, "limit en az 1 olmalıdır.")
    .max(
      MATCH_SUGGESTIONS_MAX_LIMIT,
      `limit en fazla ${MATCH_SUGGESTIONS_MAX_LIMIT} olabilir.`
    )
    .default(MATCH_SUGGESTIONS_DEFAULT_LIMIT),
});
