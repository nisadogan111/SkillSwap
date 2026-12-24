// Opak keyset cursor: sıralama alanı (zaman damgası) + eşitlikte sırayı belirleyen id.
// OFFSET'in aksine sayfa derinliğinden bağımsız olarak indeks üzerinden tek aralık taraması yapar
// ve araya yeni kayıt girse bile kayma/tekrar oluşmaz.
export type KeysetCursor = { at: Date; id: string };

export const CURSOR_MAX_LENGTH = 200;

export function encodeCursor({ at, id }: KeysetCursor): string {
  return Buffer.from(`${at.toISOString()}|${id}`, "utf8").toString("base64url");
}

export function decodeCursor(value: string): KeysetCursor | null {
  if (value.length === 0 || value.length > CURSOR_MAX_LENGTH) return null;
  const decoded = Buffer.from(value, "base64url").toString("utf8");
  const separator = decoded.indexOf("|");
  if (separator <= 0) return null;

  const at = new Date(decoded.slice(0, separator));
  const id = decoded.slice(separator + 1);
  if (Number.isNaN(at.getTime()) || id.length === 0 || id.length > 64) return null;
  return { at, id };
}
