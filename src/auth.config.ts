import type { NextAuthConfig } from "next-auth";

import { ensureAuthUrl } from "@/lib/auth-url";

ensureAuthUrl();

// Edge uyumlu yapılandırma: middleware bu dosyayı kullanır.
// Prisma ve bcryptjs Edge runtime'da çalışmadığı için burada import EDİLMEZ.

export const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile",
  "/skills",
  "/matches",
  "/messages",
  "/sessions",
  "/points",
  "/admin",
];

export const AUTH_ROUTES = ["/login", "/register"];

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";
export const ADMIN_LOGIN_REDIRECT = "/admin";

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export const authConfig = {
  // Vercel ve özel alan adında Host başlığına güvenilir.
  // Production AUTH_URL: https://skill-swap-seven-navy.vercel.app
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      if (matchesRoute(pathname, AUTH_ROUTES)) {
        if (isLoggedIn) {
          const destination =
            auth?.user && "role" in auth.user && auth.user.role === "ADMIN"
              ? ADMIN_LOGIN_REDIRECT
              : DEFAULT_LOGIN_REDIRECT;
          return Response.redirect(new URL(destination, nextUrl));
        }
        return true;
      }

      if (matchesRoute(pathname, PROTECTED_ROUTES)) {
        // false döndüğünde NextAuth, callbackUrl ile /login'e yönlendirir.
        return isLoggedIn;
      }

      return true;
    },
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }
      if (user && "role" in user && (user.role === "ADMIN" || user.role === "USER")) {
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      if (session.user && (token.role === "ADMIN" || token.role === "USER")) {
        session.user.role = token.role;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
