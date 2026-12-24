import { z } from "zod";

import { sanitizeMessageContent } from "@/lib/validations/message";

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
    .transform((value) => {
      if (!value) return null;
      const sanitized = sanitizeMessageContent(value);
      return sanitized.length > 0 ? sanitized : null;
    }),
}).strict();

export type CreateMatchInput = z.infer<typeof createMatchSchema>;

export const MATCH_ACTIONS = ["ACCEPT", "REJECT", "CANCEL"] as const;
export type MatchAction = (typeof MATCH_ACTIONS)[number];

export const matchActionSchema = z.object({
  action: z.enum(MATCH_ACTIONS, {
    errorMap: () => ({ message: "Geçersiz işlem. ACCEPT, REJECT veya CANCEL olmalıdır." }),
  }),
}).strict();

export const MATCH_STATUS_VALUES = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
] as const;
export const MATCH_DIRECTIONS = ["all", "received", "sent"] as const;
export type MatchDirection = (typeof MATCH_DIRECTIONS)[number];

export const MATCH_HISTORY_DEFAULT_LIMIT = 10;
export const MATCH_HISTORY_MAX_LIMIT = 30;

// Geçersiz filtre değerleri hata yerine varsayılana düşer; URL'den gelen sayfa parametreleri de bu şemayı kullanır.
export const matchHistoryQuerySchema = z.object({
  status: z.enum(MATCH_STATUS_VALUES).optional().catch(undefined),
  direction: z.enum(MATCH_DIRECTIONS).default("all").catch("all"),
  cursor: z.string().trim().min(1).max(64).optional().catch(undefined),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MATCH_HISTORY_MAX_LIMIT)
    .default(MATCH_HISTORY_DEFAULT_LIMIT)
    .catch(MATCH_HISTORY_DEFAULT_LIMIT),
});

export type MatchHistoryQuery = z.infer<typeof matchHistoryQuerySchema>;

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
