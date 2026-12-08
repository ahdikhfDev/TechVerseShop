import { z } from "zod";

const bool = z
  .union([z.boolean(), z.string()])
  .transform((value) =>
    typeof value === "boolean" ? value : ["1", "true", "yes", "on"].includes(value.toLowerCase()),
  );

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_BASE_URL: z.string().url().default("http://localhost:3001"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  SEED_ADMIN_EMAIL: z.string().email().default("admin@techverse.local"),
  SEED_ADMIN_PASSWORD: z.string().default("techverse-admin-2026"),
  SEED_SUPPORT_EMAIL: z.string().email().default("support@techverse.local"),
  SEED_SUPPORT_PASSWORD: z.string().default("techverse-support-2026"),
  SEED_CUSTOMER_EMAIL: z.string().email().default("customer@techverse.local"),
  SEED_CUSTOMER_PASSWORD: z.string().default("techverse-customer-2026"),

  MIDTRANS_MOCK: bool.default(true),
  MIDTRANS_IS_PRODUCTION: bool.default(false),
  MIDTRANS_SERVER_KEY: z.string().default(""),
  MIDTRANS_CLIENT_KEY: z.string().default(""),

  STORAGE_DRIVER: z.enum(["local", "r2"]).default("local"),
  LOCAL_STORAGE_DIR: z.string().default("./storage"),
  R2_ACCOUNT_ID: z.string().default(""),
  R2_BUCKET: z.string().default(""),
  R2_ACCESS_KEY_ID: z.string().default(""),
  R2_SECRET_ACCESS_KEY: z.string().default(""),
  R2_PUBLIC_BASE_URL: z.string().default(""),

  EMAIL_DRIVER: z.enum(["mock", "resend"]).default("mock"),
  RESEND_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().default("TechVerse <hello@techverse.local>"),

  CRON_SECRET: z.string().default("dev-cron-secret"),
  LOG_LEVEL: z.string().default("info"),
  WORKER_ENABLED: bool.default(true),
  ORDER_EXPIRY_MINUTES: z.coerce.number().int().positive().default(60),
  SUBSCRIPTION_GRACE_DAYS: z.coerce.number().int().min(0).default(3),
  DOWNLOAD_LIMIT: z.coerce.number().int().positive().default(5),
  GRANT_TTL_HOURS: z.coerce.number().int().positive().default(72),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")}`,
  );
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
export const midtransMock =
  env.MIDTRANS_MOCK || env.MIDTRANS_SERVER_KEY.length === 0;
export const emailMock = env.EMAIL_DRIVER === "mock" || env.RESEND_API_KEY.length === 0;
export const storageLocal =
  env.STORAGE_DRIVER === "local" ||
  !env.R2_ACCOUNT_ID ||
  !env.R2_ACCESS_KEY_ID ||
  !env.R2_SECRET_ACCESS_KEY;
