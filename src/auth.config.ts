import type { NextAuthConfig } from "next-auth";

// Edge uyumlu yapılandırma: middleware bu dosyayı kullanır.
// Prisma ve bcryptjs Edge runtime'da çalışmadığı için burada import EDİLMEZ.

export const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile",
  "/skills",
  "/matches",
  "/messages",
  "/admin",
];

export const AUTH_ROUTES = ["/login", "/register"];

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export const authConfig = {
  // Vercel ve özel alan adında Host başlığına güvenilir; AUTH_URL yine de Production'da ayarlanmalı.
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
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      if (matchesRoute(pathname, AUTH_ROUTES)) {
        if (isLoggedIn) {
          return Response.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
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
      return token;
    },
    session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
