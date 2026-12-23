import { z } from "zod";

import { AVATAR_HOSTS } from "@/lib/avatar-hosts.mjs";

export const BIO_MAX_LENGTH = 500;
export const LOCATION_MAX_LENGTH = 100;

export function isAllowedAvatarUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      AVATAR_HOSTS.includes(url.hostname)
    );
  } catch {
    return false;
  }
}

// Boş string "alanı temizle" anlamına gelir ve veritabanına null olarak yazılır.
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null)
    .nullable();

export const updateProfileSchema = z
  .object({
    name: z
      .string({ required_error: "Ad soyad zorunludur." })
      .trim()
      .min(2, "Ad soyad en az 2 karakter olmalıdır.")
      .max(50, "Ad soyad en fazla 50 karakter olabilir."),
    bio: optionalText(
      BIO_MAX_LENGTH,
      `Biyografi en fazla ${BIO_MAX_LENGTH} karakter olabilir.`
    ),
    location: optionalText(
      LOCATION_MAX_LENGTH,
      `Konum en fazla ${LOCATION_MAX_LENGTH} karakter olabilir.`
    ),
    avatarUrl: z
      .string()
      .trim()
      .max(2048, "Avatar adresi çok uzun.")
      .refine(
        (value) => value === "" || isAllowedAvatarUrl(value),
        `Avatar, şu sitelerden birinde https ile barındırılmalıdır: ${AVATAR_HOSTS.join(", ")}`
      )
      .transform((value) => value || null)
      .nullable(),
  })
  .partial()
  // Bilinmeyen alanlar (email, passwordHash vb.) reddedilir.
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Güncellenecek en az bir alan gönderilmelidir.",
  });

export type UpdateProfileInput = z.input<typeof updateProfileSchema>;
