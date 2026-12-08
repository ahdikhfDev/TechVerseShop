import { describe, expect, it } from "vitest";
import {
  generateLicenseKey,
  generateOrderNumber,
  maskEmail,
  sanitizeFilename,
  sha256,
  slugify,
} from "@/lib/ids";

describe("slugify", () => {
  it("creates a URL-safe slug", () => {
    expect(slugify("Aurora UI Kit — 120+ Komponen Figma")).toBe("aurora-ui-kit-120-komponen-figma");
  });

  it("strips accents and trims separators", () => {
    expect(slugify("  Café & Crème  ")).toBe("cafe-creme");
  });

  it("caps length at 100 characters", () => {
    expect(slugify("a".repeat(200)).length).toBe(100);
  });
});

describe("order numbers and license keys", () => {
  it("generates a human-readable order number", () => {
    expect(generateOrderNumber(new Date("2026-12-08T10:00:00Z"))).toMatch(/^TV-261208-[A-Z2-9]{4}$/);
  });

  it("generates a grouped license key", () => {
    expect(generateLicenseKey()).toMatch(/^TV-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });
});

describe("sanitizeFilename", () => {
  it("removes path traversal and unsafe characters", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("etc-passwd");
    expect(sanitizeFilename("File Produk (final)!.zip")).toBe("File-Produk-final-.zip");
  });

  it("falls back to file", () => {
    expect(sanitizeFilename("...")).toBe("file");
  });
});

describe("hashing and masking", () => {
  it("hashes deterministically with sha256", () => {
    expect(sha256("techverse")).toBe(sha256("techverse"));
    expect(sha256("techverse")).toHaveLength(64);
  });

  it("masks an email without exposing the local part", () => {
    expect(maskEmail("rani@techverse.local")).toBe("ra**@techverse.local");
  });
});
