import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Email wajib diisi.")
  .email("Format email tidak valid.")
  .max(180);

export const passwordSchema = z
  .string()
  .min(12, "Password minimal 12 karakter.")
  .max(120, "Password maksimal 120 karakter.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
  email: emailSchema,
  password: passwordSchema,
  newsletterOptIn: z.boolean().optional().default(true),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password wajib diisi."),
  remember: z.boolean().optional().default(false),
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export const checkoutSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9+\-\s()]*$/, "Nomor telepon tidak valid.")
    .optional()
    .or(z.literal("")),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
  createAccount: z.boolean().optional().default(false),
  password: z.string().max(120).optional().or(z.literal("")),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Setujui syarat dan lisensi." }) }),
  idempotencyKey: z.string().min(8).max(80),
});

export const subscriptionCheckoutSchema = z.object({
  planId: z.string().min(1),
  acceptTerms: z.literal(true),
  idempotencyKey: z.string().min(8).max(80),
});

export const newsletterSchema = z.object({
  email: emailSchema,
  source: z.string().max(40).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  orderNumber: z.string().trim().max(40).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Tulis pesan minimal 10 karakter.").max(4000),
});

export const licenseVerifySchema = z.object({
  productSlug: z.string().trim().min(1),
  key: z.string().trim().min(8).max(40),
  instanceId: z.string().trim().min(3).max(200),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  newsletterOptIn: z.boolean().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
  newPassword: passwordSchema,
});

export const cartAddSchema = z.object({ productId: z.string().min(1) });
export const cartCouponSchema = z.object({ code: z.string().trim().min(1).max(40) });

export const lessonProgressSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean(),
});

export const adminProductSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(120).optional().or(z.literal("")),
  kind: z.enum(["template", "preset", "ebook", "course", "software", "bundle"]),
  categoryId: z.string().min(1),
  shortDescription: z.string().trim().min(10).max(240),
  description: z.string().trim().min(20),
  price: z.coerce.number().int().min(0).max(500_000_000),
  compareAt: z.coerce.number().int().min(0).max(500_000_000).optional(),
  coverUrl: z.string().trim().min(1),
  version: z.string().trim().max(20).default("1.0.0"),
  includedInSubscription: z.boolean().default(true),
  licenseRequired: z.boolean().default(false),
  maxActivations: z.coerce.number().int().min(1).max(50).default(3),
  downloadLimit: z.coerce.number().int().min(1).max(50).default(5),
  featured: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  seoTitle: z.string().trim().max(80).optional().or(z.literal("")),
  seoDescription: z.string().trim().max(180).optional().or(z.literal("")),
});

export const checkoutQuoteSchema = z.object({ couponCode: z.string().trim().max(40).optional() });
