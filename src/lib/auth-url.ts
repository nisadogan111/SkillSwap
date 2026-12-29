const PRODUCTION_URL = "https://skill-swap-seven-navy.vercel.app";

function stripTrailingSlash(value: string) {
  return value.replace(/\/$/, "");
}

function firstHttpsUrl(...values: Array<string | undefined>) {
  for (const value of values) {
    if (!value) continue;
    return stripTrailingSlash(value);
  }
  return null;
}

// NextAuth v5, AUTH_URL yoksa Host başlığına güvenir (trustHost).
// Vercel/Netlify production'da kanonik canlı adres yoksa giriş callback'i domain sapması yaşayabilir.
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

  const netlifyUrl = firstHttpsUrl(
    process.env.URL,
    process.env.DEPLOY_PRIME_URL,
    process.env.DEPLOY_URL
  );
  if (netlifyUrl) {
    return netlifyUrl;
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
