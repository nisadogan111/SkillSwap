import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import {
  ADMIN_LOGIN_REDIRECT,
  AUTH_ROUTES,
  DEFAULT_LOGIN_REDIRECT,
  PROTECTED_ROUTES,
  authConfig,
} from "@/auth.config";

const { auth } = NextAuth(authConfig);

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export default auth((req) => {
  const { pathname, origin } = req.nextUrl;
  const isLoggedIn = !!req.auth?.user;
  const role = req.auth?.user?.role;

  if (matchesRoute(pathname, AUTH_ROUTES) && isLoggedIn) {
    const destination = role === "ADMIN" ? ADMIN_LOGIN_REDIRECT : DEFAULT_LOGIN_REDIRECT;
    return NextResponse.redirect(new URL(destination, origin));
  }

  if (matchesRoute(pathname, PROTECTED_ROUTES) && !isLoggedIn) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.href);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminPath =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/");
  // loading.tsx akışı başlattığı için sayfadaki notFound() 200 bırakabiliyor.
  // JWT rolü USER ise olmayan bir yola rewrite ederek gerçek 404 üretilir.
  // Asıl yetki yine sayfada ve API'de veritabanından doğrulanır.
  // CVE-2025-29927 ile middleware atlansa bile layout/route handler kontrolü kalır.
  if (isAdminPath && role === "USER") {
    return NextResponse.rewrite(new URL("/__skillswap_admin_denied", origin));
  }
});

export const config = {
  // API, Next.js iç dosyaları ve statik varlıklar hariç tüm rotalar.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
