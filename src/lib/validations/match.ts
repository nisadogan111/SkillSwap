import { z } from "zod";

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
