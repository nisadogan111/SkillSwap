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

type JsonBodyResult =
  | { ok: true; body: unknown }
  | { ok: false; response: NextResponse };

export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { ok: false, response: errorResponse(415, "İstek gövdesi JSON olmalıdır.") };
  }
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, response: errorResponse(400, "Geçersiz JSON gövdesi.") };
  }
}
