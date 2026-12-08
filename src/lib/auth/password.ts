import { Algorithm, hash, verify } from "@node-rs/argon2";

const OPTIONS = {
  algorithm: 2 as Algorithm,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

export async function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

const COMMON = new Set([
  "password",
  "password123",
  "123456789012",
  "qwertyuiop12",
  "techverse-admin-2026",
  "techverse-support-2026",
  "techverse-customer-2026",
]);

export function assertStrongPassword(password: string): void {
  if (password.length < 12) throw new Error("Password minimal 12 karakter.");
  if (COMMON.has(password)) throw new Error("Password terlalu umum.");
}
