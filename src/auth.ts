import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import {
  AUTH_RATE_LIMITS,
  getClientIp,
  rateLimit,
  resetRateLimit,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";

export class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Şifre", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const rateLimitKey = `login:${getClientIp(request.headers)}:${email}`;

        if (!rateLimit(rateLimitKey, AUTH_RATE_LIMITS.login).success) {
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
          },
        });

        const isValid = await verifyPassword(password, user?.passwordHash);
        if (!user || !isValid) return null;

        resetRateLimit(rateLimitKey);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatarUrl,
        };
      },
    }),
  ],
});
