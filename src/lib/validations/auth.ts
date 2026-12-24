import { z } from "zod";

// bcrypt yalnızca ilk 72 baytı hash'ler; daha uzun şifreler sessizce kırpılır.
const PASSWORD_MAX_LENGTH = 72;

const emailSchema = z
  .string({ required_error: "E-posta zorunludur." })
  .trim()
  .toLowerCase()
  .min(1, "E-posta zorunludur.")
  .max(254, "E-posta en fazla 254 karakter olabilir.")
  .email("Geçerli bir e-posta adresi girin.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: "Şifre zorunludur." })
    .min(1, "Şifre zorunludur.")
    .max(PASSWORD_MAX_LENGTH, "Şifre en fazla 72 karakter olabilir."),
}).strict();

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: "Ad soyad zorunludur." })
      .trim()
      .min(2, "Ad soyad en az 2 karakter olmalıdır.")
      .max(50, "Ad soyad en fazla 50 karakter olabilir."),
    email: emailSchema,
    password: z
      .string({ required_error: "Şifre zorunludur." })
      .min(8, "Şifre en az 8 karakter olmalıdır.")
      .max(PASSWORD_MAX_LENGTH, "Şifre en fazla 72 karakter olabilir.")
      .regex(/[a-zA-ZğüşöçıİĞÜŞÖÇ]/, "Şifre en az bir harf içermelidir.")
      .regex(/[0-9]/, "Şifre en az bir rakam içermelidir."),
    confirmPassword: z.string({ required_error: "Şifre tekrarı zorunludur." }),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
