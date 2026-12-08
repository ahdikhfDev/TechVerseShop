import { createHash, randomBytes, randomInt } from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { jakartaDateParts } from "./date";

export const newId = (): string => createId();

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomCode(length: number): string {
  let output = "";
  for (let i = 0; i < length; i += 1) {
    output += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return output;
}

export function generateOrderNumber(now = new Date()): string {
  const { year, month, day } = jakartaDateParts(now);
  return `TV-${year.slice(2)}${month}${day}-${randomCode(4)}`;
}

export function generateLicenseKey(): string {
  return `TV-${randomCode(4)}-${randomCode(4)}-${randomCode(4)}`;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function sanitizeFilename(value: string): string {
  const safe = value
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/^[.\-]+/, "")
    .replace(/[.\-]+$/, "")
    .slice(0, 140);
  return safe || "file";
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "—";
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.min(5, Math.max(1, local.length - 2)))}@${domain}`;
}

export function maskName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] ?? name;
  return `${parts[0]} ${parts[parts.length - 1]?.[0] ?? ""}.`;
}
