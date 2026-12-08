import { prisma, type Tx } from "./db";
import { newId, randomToken, sha256 } from "./ids";
import { AppError } from "./errors";
import { getSettings } from "./settings";

export interface AccessSubject {
  userId?: string | null;
  email?: string | null;
}

export async function getActiveSubscription(userId: string, now = new Date()) {
  const settings = await getSettings();
  const graceMs = settings.graceDays * 86_400_000;
  const subscription = await prisma.subscription.findFirst({
    where: {
      userId,
      status: { in: ["active", "cancelled"] },
      currentPeriodEnd: { gt: new Date(now.getTime() - graceMs) },
    },
    include: { plan: true },
    orderBy: { currentPeriodEnd: "desc" },
  });
  return subscription;
}

export async function hasEntitlement(
  subject: AccessSubject,
  productId: string,
  now = new Date(),
): Promise<boolean> {
  const where: Array<Record<string, unknown>> = [];
  if (subject.userId) where.push({ userId: subject.userId });
  if (subject.email) where.push({ email: subject.email.toLowerCase() });
  if (where.length === 0) return false;

  const count = await prisma.entitlement.count({
    where: {
      productId,
      OR: where as never,
      revokedAt: null,
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
    },
  });
  return count > 0;
}

export async function canAccessProduct(
  subject: AccessSubject,
  product: { id: string; includedInSubscription: boolean },
  now = new Date(),
): Promise<boolean> {
  if (await hasEntitlement(subject, product.id, now)) return true;
  if (product.includedInSubscription && subject.userId) {
    const subscription = await getActiveSubscription(subject.userId, now);
    if (subscription) return true;
  }
  return false;
}

export async function getOrCreateSubscriptionEntitlement(
  userId: string,
  productId: string,
) {
  const subscription = await getActiveSubscription(userId);
  if (!subscription) throw new AppError("SUBSCRIPTION_EXPIRED");
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product?.includedInSubscription) throw new AppError("FORBIDDEN");

  const settings = await getSettings();
  const expiresAt = new Date(
    subscription.currentPeriodEnd.getTime() + settings.graceDays * 86_400_000,
  );
  const existing = await prisma.entitlement.findFirst({
    where: { userId, productId, sourceType: "subscription", revokedAt: null },
  });
  if (existing) {
    if (!existing.expiresAt || existing.expiresAt < expiresAt) {
      await prisma.entitlement.update({ where: { id: existing.id }, data: { expiresAt } });
    }
    return existing;
  }
  return prisma.entitlement.create({
    data: {
      id: newId(),
      userId,
      email: "",
      productId,
      sourceType: "subscription",
      subscriptionId: subscription.id,
      grantedAt: new Date(),
      expiresAt,
    },
  });
}

export async function createDownloadGrant(
  entitlementId: string,
  context: "email" | "library" | "manual",
  ttlHours: number,
  maxDownloads: number,
) {
  const entitlement = await prisma.entitlement.findUnique({
    where: { id: entitlementId },
    include: { subscription: true },
  });
  if (!entitlement || entitlement.revokedAt) throw new AppError("ENTITLEMENT_REVOKED");
  const now = new Date();
  if (entitlement.expiresAt && entitlement.expiresAt <= now) {
    if (
      entitlement.sourceType === "subscription" &&
      entitlement.subscription &&
      entitlement.subscription.currentPeriodEnd > now
    ) {
      // Subscription period still active; extend lazily.
    } else {
      throw new AppError("ENTITLEMENT_REVOKED", { message: "Akses produk ini sudah berakhir." });
    }
  }

  const token = randomToken(32);
  const grant = await prisma.downloadGrant.create({
    data: {
      id: newId(),
      entitlementId,
      tokenHash: sha256(token),
      expiresAt: new Date(now.getTime() + ttlHours * 3_600_000),
      maxDownloads,
      context,
    },
  });
  return { grant, token };
}

export async function resolveDownloadGrant(
  token: string,
  meta: { ip?: string | null; userAgent?: string | null; productFileId?: string },
) {
  const grant = await prisma.downloadGrant.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      entitlement: { include: { subscription: true, product: true } },
    },
  });
  if (!grant) throw new AppError("NOT_FOUND");
  if (grant.revokedAt) throw new AppError("DOWNLOAD_REVOKED");
  if (grant.expiresAt <= new Date()) throw new AppError("DOWNLOAD_EXPIRED");
  if (grant.downloadsUsed >= grant.maxDownloads) throw new AppError("DOWNLOAD_LIMIT_REACHED");
  if (grant.entitlement.revokedAt) throw new AppError("ENTITLEMENT_REVOKED");
  if (grant.entitlement.expiresAt && grant.entitlement.expiresAt <= new Date()) {
    throw new AppError("ENTITLEMENT_REVOKED");
  }

  if (meta.productFileId) {
    const file = await prisma.productFile.findFirst({
      where: { id: meta.productFileId, productId: grant.entitlement.productId },
    });
    if (!file) throw new AppError("NOT_FOUND");
    return completeDownload(grant, file, meta);
  }

  const file = await prisma.productFile.findFirst({
    where: {
      productId: grant.entitlement.productId,
      release: { status: "active", isDefault: true },
    },
    orderBy: { sortOrder: "asc" },
  });
  if (!file) throw new AppError("NOT_FOUND", {
    message: "File utama belum tersedia untuk produk ini.",
  });
  return completeDownload(grant, file, meta);
}

async function completeDownload(
  grant: {
    id: string;
    entitlementId: string;
    downloadsUsed: number;
    maxDownloads: number;
    entitlement: { productId: string };
  },
  file: { id: string; objectKey: string; label: string; contentType: string },
  meta: { ip?: string | null; userAgent?: string | null },
) {
  const now = new Date();
  await prisma.$transaction([
    prisma.downloadGrant.update({
      where: { id: grant.id },
      data: { downloadsUsed: { increment: 1 }, lastDownloadAt: now },
    }),
    prisma.downloadEvent.create({
      data: {
        id: newId(),
        grantId: grant.id,
        productFileId: file.id,
        ip: meta.ip ?? null,
        userAgent: meta.userAgent?.slice(0, 255) ?? null,
      },
    }),
  ]);
  return { grant, file, downloadsLeft: grant.maxDownloads - grant.downloadsUsed - 1 };
}

export interface LibraryEntitlement {
  id: string;
  productId: string;
  sourceType: string;
  grantedAt: Date;
  revokedAt: Date | null;
  product: {
    id: string;
    slug: string;
    title: string;
    kind: string;
    coverUrl: string;
    status: string;
    version: string;
  };
}

export async function getLibrary(userId: string) {
  const subscription = await getActiveSubscription(userId);
  const entitlements = await prisma.entitlement.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          title: true,
          kind: true,
          coverUrl: true,
          status: true,
          version: true,
        },
      },
    },
    orderBy: { grantedAt: "desc" },
  });

  const includedProducts = subscription
    ? await prisma.product.findMany({
        where: {
          includedInSubscription: true,
          OR: [{ status: "published" }, { status: "archived" }],
        },
        orderBy: [{ salesCount: "desc" }, { title: "asc" }],
        select: {
          id: true,
          slug: true,
          title: true,
          kind: true,
          coverUrl: true,
          status: true,
          version: true,
        },
      })
    : [];

  const licenses = await prisma.licenseKey.findMany({
    where: { entitlement: { userId } },
    include: {
      product: { select: { title: true, slug: true } },
      entitlement: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    subscription,
    entitlements: entitlements as LibraryEntitlement[],
    includedProducts,
    licenses,
  };
}

export async function createLibraryGrant(userId: string, productId: string) {
  const direct = await prisma.entitlement.findFirst({
    where: {
      userId,
      productId,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { grantedAt: "desc" },
  });
  let entitlement = direct;
  if (!entitlement) {
    entitlement = await getOrCreateSubscriptionEntitlement(userId, productId);
  }
  return createDownloadGrant(entitlement.id, "library", 0.5, 3);
}

/** Read-only grant lookup for the download landing page. */
export async function peekDownloadGrant(token: string) {
  const grant = await prisma.downloadGrant.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      entitlement: {
        include: {
          subscription: true,
          product: {
            include: {
              releases: {
                where: { status: "active", isDefault: true },
                take: 1,
                include: { files: { orderBy: { sortOrder: "asc" } } },
              },
            },
          },
        },
      },
    },
  });
  if (!grant) throw new AppError("NOT_FOUND");
  if (grant.revokedAt) throw new AppError("DOWNLOAD_REVOKED");
  if (grant.expiresAt <= new Date()) throw new AppError("DOWNLOAD_EXPIRED");
  if (grant.downloadsUsed >= grant.maxDownloads) throw new AppError("DOWNLOAD_LIMIT_REACHED");
  if (grant.entitlement.revokedAt) throw new AppError("ENTITLEMENT_REVOKED");
  if (grant.entitlement.expiresAt && grant.entitlement.expiresAt <= new Date()) {
    throw new AppError("ENTITLEMENT_REVOKED");
  }
  return grant;
}

export async function revokeOrderAccess(
  tx: Tx,
  orderId: string,
  reason: string,
) {
  const entitlements = await tx.entitlement.findMany({
    where: { orderItem: { orderId } },
    select: { id: true },
  });
  const ids = entitlements.map((entitlement) => entitlement.id);
  const now = new Date();
  if (ids.length) {
    await tx.entitlement.updateMany({
      where: { id: { in: ids } },
      data: { revokedAt: now, revokeReason: reason },
    });
    await tx.downloadGrant.updateMany({
      where: { entitlementId: { in: ids } },
      data: { revokedAt: now },
    });
    await tx.licenseKey.updateMany({
      where: { entitlementId: { in: ids } },
      data: { status: "revoked", revokedAt: now },
    });
  }
}
