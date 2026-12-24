import { z } from "zod";

import { MESSAGE_MAX_LENGTH } from "@/lib/message-limits";
import { CURSOR_MAX_LENGTH, decodeCursor } from "@/lib/pagination";

export { MESSAGE_MAX_LENGTH };
// Temizleme öncesi üst sınır: aşırı büyük gövdeler regex'lere hiç girmeden reddedilir.
const MESSAGE_RAW_MAX_LENGTH = MESSAGE_MAX_LENGTH * 4;

export const MESSAGES_DEFAULT_LIMIT = 30;
export const MESSAGES_MAX_LIMIT = 100;
export const CONVERSATIONS_DEFAULT_LIMIT = 20;
export const CONVERSATIONS_MAX_LIMIT = 50;

// Tarayıcılar etiket adından sonra "/" karakterini de ayırıcı sayar: <svg/onload=...>
const HTML_TAG_PATTERN = /<!--[\s\S]*?-->|<\/?[a-z][a-z0-9-]*(?:[\s/][^<>]*)?>/gi;
// \t ve \n dışındaki kontrol karakterleri.
const CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Görünmez / yön değiştiren karakterler (metin sahteciliği). ZWJ (\u200D) emoji dizileri için korunur.
const INVISIBLE_CHAR_PATTERN = /[\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

// Mesajlar düz metin olarak saklanır ve React ile kaçışlanarak gösterilir;
// HTML etiketlerinin ayıklanması ek bir savunma katmanıdır (ör. e-posta bildirimleri, dış istemciler).
export function sanitizeMessageContent(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(HTML_TAG_PATTERN, "")
    .replace(CONTROL_CHAR_PATTERN, "")
    .replace(INVISIBLE_CHAR_PATTERN, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const sendMessageSchema = z
  .object({
    content: z
      .string({
        required_error: "Mesaj boş olamaz.",
        invalid_type_error: "Mesaj metin olmalıdır.",
      })
      .max(MESSAGE_RAW_MAX_LENGTH, `Mesaj en fazla ${MESSAGE_MAX_LENGTH} karakter olabilir.`)
      .transform(sanitizeMessageContent)
      .pipe(
        z
          .string()
          .min(1, "Mesaj boş olamaz.")
          .max(MESSAGE_MAX_LENGTH, `Mesaj en fazla ${MESSAGE_MAX_LENGTH} karakter olabilir.`)
      ),
  })
  .strict();

export type SendMessageInput = z.input<typeof sendMessageSchema>;

export const createConversationSchema = z
  .object({
    matchId: z
      .string({ required_error: "Eşleşme belirtilmelidir." })
      .trim()
      .min(1, "Eşleşme belirtilmelidir.")
      .max(64, "Geçersiz eşleşme kimliği."),
  })
  .strict();

// Bozuk / elle değiştirilmiş cursor sessizce ilk sayfaya düşmez; 400 döner.
const cursorSchema = z
  .string()
  .max(CURSOR_MAX_LENGTH, "Geçersiz sayfalama imleci.")
  .transform((value, ctx) => {
    const cursor = decodeCursor(value);
    if (!cursor) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Geçersiz sayfalama imleci." });
      return z.NEVER;
    }
    return cursor;
  })
  .optional();

const limitSchema = (defaultLimit: number, maxLimit: number) =>
  z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit).catch(defaultLimit);

export const conversationsQuerySchema = z.object({
  cursor: cursorSchema,
  limit: limitSchema(CONVERSATIONS_DEFAULT_LIMIT, CONVERSATIONS_MAX_LIMIT),
});

export type ConversationsQuery = z.infer<typeof conversationsQuerySchema>;

// cursor: daha eski mesajlar (yukarı kaydırma) · after: daha yeni mesajlar (yoklama).
export const messagesQuerySchema = z
  .object({
    cursor: cursorSchema,
    after: cursorSchema,
    limit: limitSchema(MESSAGES_DEFAULT_LIMIT, MESSAGES_MAX_LIMIT),
  })
  .refine((query) => !(query.cursor && query.after), {
    message: "cursor ve after birlikte kullanılamaz.",
  });

export type MessagesQuery = z.infer<typeof messagesQuerySchema>;
