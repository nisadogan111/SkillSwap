"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { Prisma } from "@prisma/client";
import { signIn, signOut } from "@/auth";
import { DEFAULT_LOGIN_REDIRECT } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { AUTH_RATE_LIMITS, consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { postLoginRedirect } from "@/lib/safe-redirect";
import { loginSchema, registerSchema } from "@/lib/validations/auth";

export type AuthActionState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
};

async function signInWithCredentials(
  email: string,
  password: string,
  redirectTo: string
): Promise<AuthActionState | undefined> {
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        if ((error as AuthError & { code?: string }).code === "rate_limited") {
          return {
            error:
              "Çok fazla başarısız giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.",
          };
        }
        return { error: "E-posta veya şifre hatalı." };
      }
      return { error: "Giriş yapılamadı. Lütfen daha sonra tekrar deneyin." };
    }
    // Başarılı girişte Next.js yönlendirmesi bir hata olarak fırlatılır; yutulmamalı.
    throw error;
  }
}

export async function loginUser(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState | undefined> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const account = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { role: true },
  });

  return signInWithCredentials(
    parsed.data.email,
    parsed.data.password,
    postLoginRedirect(formData.get("callbackUrl"), account?.role)
  );
}

export async function registerUser(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState | undefined> {
  const ip = getClientIp(headers());
  const limit = await consumeRateLimit(`register:${ip}`, AUTH_RATE_LIMITS.register);
  if (!limit.success) {
    return {
      error: `Çok fazla kayıt denemesi. Lütfen ${Math.ceil(
        limit.retryAfterSeconds / 60
      )} dakika sonra tekrar deneyin.`,
    };
  }

  // Kayıt formundan rol kabul edilmez; hesap her zaman USER olarak açılır.
  if (formData.has("role")) {
    return {
      error: "Kayıt tamamlanamadı. Bilgilerini kontrol edip tekrar dene.",
    };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { name, email, password } = parsed.data;
  // Kayıtlı e-posta ifşa edilmez; süre farkı oluşmasın diye hash yine hesaplanır.
  const registerFailed: AuthActionState = {
    error: "Kayıt tamamlanamadı. Bilgilerini kontrol edip tekrar dene.",
  };

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  const passwordHash = await hashPassword(password);
  if (existing) return registerFailed;

  try {
    await prisma.user.create({
      data: { name, email, passwordHash, role: "USER" },
      select: { id: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return registerFailed;
    }
    console.error("[registerUser] Kullanıcı oluşturulamadı:", error);
    return { error: "Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin." };
  }

  return signInWithCredentials(email, password, DEFAULT_LOGIN_REDIRECT);
}

export async function logoutUser() {
  await signOut({ redirectTo: "/" });
}
