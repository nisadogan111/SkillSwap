import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function errorResponse(
  status: number,
  error: string,
  extra?: Record<string, unknown>,
  headers?: HeadersInit
) {
  return NextResponse.json({ error, ...extra }, { status, headers });
}

export function validationErrorResponse(error: ZodError) {
  const { fieldErrors, formErrors } = error.flatten();
  return errorResponse(400, formErrors[0] ?? "Lütfen hatalı alanları düzeltin.", {
    fieldErrors,
  });
}

export function rateLimitResponse(retryAfterSeconds: number) {
  return errorResponse(
    429,
    "Çok fazla istek gönderdin. Lütfen biraz sonra tekrar dene.",
    undefined,
    { "Retry-After": String(retryAfterSeconds) }
  );
}

function allowedHosts(request: Request): Set<string> {
  const hosts = new Set<string>();
  const host = request.headers.get("host");
  if (host) hosts.add(host.toLowerCase());

  for (const value of [process.env.AUTH_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue;
    try {
      hosts.add(new URL(value).host.toLowerCase());
    } catch {
      // Geçersiz ortam değeri yok sayılır.
    }
  }
  return hosts;
}

// Tarayıcı CSRF: Origin varsa aynı kökenden gelmelidir.
// Origin yoksa (Playwright request, sunucu istemcisi) JSON Content-Type koruması kalır.
export function assertSameOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    if (!allowedHosts(request).has(originHost)) {
      return errorResponse(403, "Geçersiz istek kaynağı.");
    }
  } catch {
    return errorResponse(403, "Geçersiz istek kaynağı.");
  }
  return null;
}

type JsonBodyResult =
  | { ok: true; body: unknown }
  | { ok: false; response: NextResponse };

export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const originError = assertSameOrigin(request);
  if (originError) return { ok: false, response: originError };

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { ok: false, response: errorResponse(415, "İstek gövdesi JSON olmalıdır.") };
  }
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, response: errorResponse(400, "Geçersiz JSON gövdesi.") };
  }
}
