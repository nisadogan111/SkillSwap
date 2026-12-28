const PRODUCTION_URL = "https://skill-swap-seven-navy.vercel.app";

function stripTrailingSlash(value: string) {
  return value.replace(/\/$/, "");
}

// NextAuth v5, AUTH_URL yoksa Host başlığına güvenir (trustHost).
// Vercel production'da kanonik canlı adres yoksa giriş callback'i domain sapması yaşayabilir.
export function resolveAuthUrl() {
  if (process.env.AUTH_URL) {
    return stripTrailingSlash(process.env.AUTH_URL);
  }

  if (process.env.VERCEL_ENV === "production") {
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    }
    return PRODUCTION_URL;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}

export function ensureAuthUrl() {
  if (!process.env.AUTH_URL) {
    process.env.AUTH_URL = resolveAuthUrl();
  }
  if (!process.env.AUTH_TRUST_HOST) {
    process.env.AUTH_TRUST_HOST = "true";
  }
}
