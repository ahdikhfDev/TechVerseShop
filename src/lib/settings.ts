import { prisma } from "./db";
import { env } from "./env";

export interface StoreSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  baseUrl: string;
  currency: string;
  downloadLimit: number;
  grantTtlHours: number;
  orderExpiryMinutes: number;
  graceDays: number;
  licenseText: string;
  newsletterEnabled: boolean;
  subscriptionReminderH3: boolean;
  subscriptionReminderH1: boolean;
  updatedAt?: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "TechVerse",
  tagline: "Discover. Shop. Upgrade.",
  supportEmail: "support@techverse.local",
  baseUrl: env.APP_BASE_URL,
  currency: "IDR",
  downloadLimit: env.DOWNLOAD_LIMIT,
  grantTtlHours: env.GRANT_TTL_HOURS,
  orderExpiryMinutes: env.ORDER_EXPIRY_MINUTES,
  graceDays: env.SUBSCRIPTION_GRACE_DAYS,
  licenseText:
    "Lisensi standar untuk satu pengguna. Aset boleh dipakai untuk proyek pribadi maupun komersial. Kamu tidak boleh menjual ulang, membagikan ulang, atau mendistribusikan file sebagai aset.",
  newsletterEnabled: true,
  subscriptionReminderH3: true,
  subscriptionReminderH1: true,
};

export async function getSettings(): Promise<StoreSettings> {
  const rows = await prisma.setting.findMany();
  const merged: StoreSettings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key in merged && row.value !== null) {
      (merged as unknown as Record<string, unknown>)[row.key] = row.value;
    }
  }
  return merged;
}

export async function updateSettings(
  patch: Partial<StoreSettings>,
  actorUserId: string,
): Promise<StoreSettings> {
  const current = await getSettings();
  const entries = Object.entries(patch).filter(([key]) => key in DEFAULT_SETTINGS);
  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        create: { id: `set_${key}`, key, value: value as never, updatedByUserId: actorUserId },
        update: { value: value as never, updatedByUserId: actorUserId },
      }),
    ),
  );
  return { ...current, ...patch, updatedAt: new Date().toISOString() };
}
