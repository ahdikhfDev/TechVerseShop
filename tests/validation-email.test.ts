import { describe, expect, it } from "vitest";
import { checkoutSchema, licenseVerifySchema, registerSchema } from "@/lib/validation";
import { renderEmail } from "@/lib/email/templates";

describe("registerSchema", () => {
  it("rejects short passwords", () => {
    const result = registerSchema.safeParse({
      name: "Rani Putri",
      email: "rani@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a valid registration", () => {
    const result = registerSchema.safeParse({
      name: "Rani Putri",
      email: "rani@example.com",
      password: "correct-horse-battery",
    });
    expect(result.success).toBe(true);
  });
});

describe("checkoutSchema", () => {
  const base = {
    email: "rani@example.com",
    name: "Rani Putri",
    acceptTerms: true,
    idempotencyKey: "idem-12345678",
  };

  it("requires accepting the license terms", () => {
    const result = checkoutSchema.safeParse({ ...base, acceptTerms: false });
    expect(result.success).toBe(false);
  });

  it("accepts an empty phone", () => {
    const result = checkoutSchema.safeParse({ ...base, phone: "" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid phone characters", () => {
    const result = checkoutSchema.safeParse({ ...base, phone: "call-me" });
    expect(result.success).toBe(false);
  });
});

describe("licenseVerifySchema", () => {
  it("requires a key and instance id", () => {
    expect(licenseVerifySchema.safeParse({ productSlug: "x", key: "TV-1", instanceId: "a" }).success).toBe(false);
    expect(
      licenseVerifySchema.safeParse({
        productSlug: "nextjs-saas-starter",
        key: "TV-DEMO-01KM-4QXR-8T1A",
        instanceId: "demo-macbook",
      }).success,
    ).toBe(true);
  });
});

describe("email templates", () => {
  it("escapes buyer-provided values", () => {
    const { html, subject } = renderEmail("order_receipt", {
      name: "<script>alert(1)</script>",
      orderNumber: "TV-261208-ABCD",
      items: [{ title: "<b>Produk</b>", price: 100000 }],
      total: 100000,
    });
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
    expect(subject).toContain("TV-261208-ABCD");
  });

  it("contains a call to action for download emails", () => {
    const { subject, html } = renderEmail("download_ready", {
      name: "Rani",
      orderNumber: "TV-261208-ABCD",
      downloads: [
        {
          label: "Aurora UI Kit",
          url: "https://example.com/download/token",
          expiresAt: "9 Des 2026 10:00",
          downloadsLeft: 5,
        },
      ],
    });
    expect(subject).toContain("TV-261208-ABCD");
    expect(html).toContain("https://example.com/download/token");
  });
});
