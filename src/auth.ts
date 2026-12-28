import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { ensureAuthUrl } from "@/lib/auth-url";
import { prisma } from "@/lib/prisma";

ensureAuthUrl();
import { verifyPassword } from "@/lib/password";
import {
  AUTH_RATE_LIMITS,
  consumeRateLimit,
  getClientIp,
  resetRateLimitShared,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";

export class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt(params) {
      const token = authConfig.callbacks.jwt(params);
      if (params.user?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: params.user.id },
          select: { role: true },
        });
        token.role = dbUser?.role ?? "USER";
      }
      // Oturum güncellemesinde istemcinin gönderdiği veriye güvenilmez;
      // ad, avatar ve rol her zaman veritabanından yeniden okunur.
      if (params.trigger === "update" && token.id) {
        const user = await prisma.user.findUnique({
          where: { id: token.id },
          select: { name: true, avatarUrl: true, role: true },
        });
        if (user) {
          token.name = user.name;
          token.picture = user.avatarUrl;
          token.role = user.role;
        }
      }
      return token;
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Şifre", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
        });
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const rateLimitKey = `login:${getClientIp(request.headers)}:${email}`;
        const emailRateLimitKey = `login-email:${email}`;

        const [ipLimit, emailLimit] = await Promise.all([
          consumeRateLimit(rateLimitKey, AUTH_RATE_LIMITS.login),
          consumeRateLimit(emailRateLimitKey, AUTH_RATE_LIMITS.loginPerEmail),
        ]);
        if (!ipLimit.success || !emailLimit.success) {
          console.warn("[auth] Giriş rate limit aşıldı.");
          throw new RateLimitedError();
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
            passwordHash: true,
            role: true,
          },
        });

        const isValid = await verifyPassword(password, user?.passwordHash);
        if (!user || !isValid) return null;

        await resetRateLimitShared(rateLimitKey);
        await resetRateLimitShared(emailRateLimitKey);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatarUrl,
          role: user.role,
        };
      },
    }),
  ],
});
