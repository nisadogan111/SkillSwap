import { z } from "zod";

import { sanitizeMessageContent } from "@/lib/validations/message";

export const SESSION_TYPES = ["ONLINE", "IN_PERSON"] as const;
export const SESSION_STATUSES = [
  "PLANNED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

function normalizeSessionType(value: unknown) {
  if (typeof value !== "string") return value;
  const normalized = value.trim().toLowerCase().replace(/-/g, "_");
  if (normalized === "online") return "ONLINE";
  if (normalized === "in_person") return "IN_PERSON";
  return value;
}

function normalizeSessionStatus(value: unknown) {
  if (typeof value !== "string") return value;
  const normalized = value.trim().toLowerCase();
  if (normalized === "planned") return "PLANNED";
  if (normalized === "completed") return "COMPLETED";
  if (normalized === "cancelled" || normalized === "canceled") return "CANCELLED";
  if (normalized === "no_show") return "NO_SHOW";
  return value;
}

export const SESSION_ACTIONS = ["COMPLETE", "CANCEL", "NO_SHOW"] as const;

export type SessionTypeValue = (typeof SESSION_TYPES)[number];
export type SessionStatusValue = (typeof SESSION_STATUSES)[number];
export type SessionAction = (typeof SESSION_ACTIONS)[number];

export const SESSION_NOTES_MAX_LENGTH = 300;
export const MEETING_LINK_MAX_LENGTH = 500;
export const SESSIONS_DEFAULT_LIMIT = 20;
export const SESSIONS_MAX_LIMIT = 50;

const MEETING_LINK_PATTERN =
  /^https:\/\/[^\s/$.?#].[^\s]*$/i;

export function isAllowedMeetingLink(value: string): boolean {
  if (!MEETING_LINK_PATTERN.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

// Date.parse "1" gibi belirsiz değerleri ve veritabanının kabul etmediği yılları da çözer.
function isValidSessionDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
  const year = new Date(value).getUTCFullYear();
  return year >= 2000 && year <= 2100;
}

const meetingLinkSchema = z
  .string()
  .trim()
  .max(MEETING_LINK_MAX_LENGTH, `Toplantı linki en fazla ${MEETING_LINK_MAX_LENGTH} karakter olabilir.`)
  .refine(isAllowedMeetingLink, "Geçerli bir https toplantı linki girin (Zoom, Meet veya Jitsi).");

// Veritabanındaki kolon adı (meeting_link) API gövdesinde de kabul edilir.
function acceptMeetingLinkAlias(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const { meeting_link: alias, ...rest } = value as Record<string, unknown>;
  if (alias === undefined) return value;
  return rest.meetingLink === undefined ? { ...rest, meetingLink: alias } : value;
}

const createSessionObjectSchema = z
  .object({
    matchId: z
      .string({ required_error: "Eşleşme seçilmelidir." })
      .trim()
      .min(1, "Eşleşme seçilmelidir.")
      .max(64, "Geçersiz eşleşme kimliği."),
    type: z
      .preprocess(
        normalizeSessionType,
        z.enum(SESSION_TYPES, {
          errorMap: () => ({ message: "Oturum türü online veya yüz yüze olmalıdır." }),
        })
      )
      .default("IN_PERSON"),
    meetingLink: z
      .string()
      .trim()
      .max(MEETING_LINK_MAX_LENGTH)
      .optional()
      .nullable()
      .transform((value) => (value && value.length > 0 ? value : null)),
    scheduledAt: z
      .string({ required_error: "Oturum tarihi seçilmelidir." })
      .trim()
      .min(1, "Oturum tarihi seçilmelidir.")
      .refine(isValidSessionDate, "Geçerli bir tarih girin."),
    notes: z
      .string()
      .trim()
      .max(SESSION_NOTES_MAX_LENGTH, `Not en fazla ${SESSION_NOTES_MAX_LENGTH} karakter olabilir.`)
      .optional()
      // Form, doğrulanmış çıktıyı (boş not = null) sunucuya gönderir.
      .nullable()
      .transform((value) => {
        if (!value) return null;
        const sanitized = sanitizeMessageContent(value);
        return sanitized.length > 0 ? sanitized : null;
      }),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.type === "ONLINE") {
      if (!value.meetingLink) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["meetingLink"],
          message: "Online oturum için toplantı linki zorunludur.",
        });
        return;
      }
      const parsed = meetingLinkSchema.safeParse(value.meetingLink);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["meetingLink"],
          message: parsed.error.issues[0]?.message ?? "Geçersiz toplantı linki.",
        });
      }
    }
  });

export const createSessionSchema = z.preprocess(
  acceptMeetingLinkAlias,
  createSessionObjectSchema
);

export type CreateSessionInput = z.infer<typeof createSessionSchema>;

export const sessionActionSchema = z
  .object({
    action: z.enum(SESSION_ACTIONS, {
      errorMap: () => ({ message: "Geçersiz işlem. COMPLETE, CANCEL veya NO_SHOW olmalıdır." }),
    }),
    noShowUserId: z.string().trim().min(1).max(64).optional(),
  })
  .strict();

export const sessionListQuerySchema = z.object({
  status: z.preprocess(normalizeSessionStatus, z.enum(SESSION_STATUSES).optional()).catch(undefined),
  cursor: z.string().trim().min(1).max(64).optional().catch(undefined),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SESSIONS_MAX_LIMIT)
    .default(SESSIONS_DEFAULT_LIMIT)
    .catch(SESSIONS_DEFAULT_LIMIT),
});

export type SessionListQuery = z.infer<typeof sessionListQuerySchema>;
