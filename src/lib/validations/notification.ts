import { z } from "zod";

export const NOTIFICATIONS_DEFAULT_LIMIT = 10;
export const NOTIFICATIONS_MAX_LIMIT = 30;
const MARK_READ_MAX_IDS = 50;

export const notificationsQuerySchema = z.object({
  cursor: z.string().trim().min(1).max(64).optional().catch(undefined),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(NOTIFICATIONS_MAX_LIMIT)
    .default(NOTIFICATIONS_DEFAULT_LIMIT)
    .catch(NOTIFICATIONS_DEFAULT_LIMIT),
});

// Ya belirli bildirimler (ids) ya da tümü (all: true) okundu işaretlenir.
export const markNotificationsReadSchema = z.union([
  z.object({
    ids: z
      .array(z.string().trim().min(1).max(64), {
        invalid_type_error: "ids bir dizi olmalıdır.",
      })
      .min(1, "En az bir bildirim seçilmelidir.")
      .max(MARK_READ_MAX_IDS, `Tek seferde en fazla ${MARK_READ_MAX_IDS} bildirim işaretlenebilir.`),
  }),
  z.object({ all: z.literal(true) }),
]);

export type MarkNotificationsReadInput = z.infer<typeof markNotificationsReadSchema>;
