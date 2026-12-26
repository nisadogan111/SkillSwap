import { ADMIN_LOGIN_REDIRECT, DEFAULT_LOGIN_REDIRECT } from "@/auth.config";

const REDIRECT_MAX_LENGTH = 2048;
const INTERNAL_ORIGIN = "http://skillswap.internal";
// Tarayıcılar URL'deki sekme/satır sonlarını yok sayar ve "\" karakterini "/" gibi yorumlar:
// "/\t/evil.com" ve "/\evil.com" pratikte "//evil.com" (başka siteye) olur.
const UNSAFE_CHARS = /[\\\u0000-\u001F\u007F]/;

// Açık yönlendirme (open redirect) saldırısını önler: yalnızca site içi yollar.
export function safeRedirect(
  callbackUrl: unknown,
  fallback: string = DEFAULT_LOGIN_REDIRECT
): string {
  if (
    typeof callbackUrl !== "string" ||
    callbackUrl.length > REDIRECT_MAX_LENGTH ||
    !callbackUrl.startsWith("/") ||
    UNSAFE_CHARS.test(callbackUrl)
  ) {
    return fallback;
  }

  try {
    const url = new URL(callbackUrl, INTERNAL_ORIGIN);
    if (url.origin !== INTERNAL_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

// Admin girişinde varsayılan hedef /admin olur; açık /dashboard yönlendirmesi de panele alınır.
export function postLoginRedirect(
  callbackUrl: unknown,
  role: "ADMIN" | "USER" | null | undefined
): string {
  const fallback = role === "ADMIN" ? ADMIN_LOGIN_REDIRECT : DEFAULT_LOGIN_REDIRECT;
  const target = safeRedirect(callbackUrl, fallback);
  if (role === "ADMIN" && (target === "/dashboard" || target === "/")) {
    return ADMIN_LOGIN_REDIRECT;
  }
  return target;
}
