import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// Kullanıcı bulunamadığında da karşılaştırma yapılır; böylece yanıt süresinden
// e-postanın kayıtlı olup olmadığı anlaşılamaz.
let dummyHash: Promise<string> | undefined;

export function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, SALT_ROUNDS);
}

export async function verifyPassword(
  plainText: string,
  passwordHash: string | null | undefined
): Promise<boolean> {
  if (!passwordHash) {
    dummyHash ??= bcrypt.hash("skillswap-timing-guard", SALT_ROUNDS);
    await bcrypt.compare(plainText, await dummyHash);
    return false;
  }
  return bcrypt.compare(plainText, passwordHash);
}
