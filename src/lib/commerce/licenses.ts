import { prisma, type Tx } from "../db";
import { generateLicenseKey, newId } from "../ids";
import { AppError } from "../errors";
import type { Entitlement, LicenseKey, Product } from "@prisma/client";

async function uniqueKey(tx: Tx): Promise<string> {
  for (let i = 0; i < 8; i += 1) {
    const key = generateLicenseKey();
    const exists = await tx.licenseKey.findUnique({ where: { key }, select: { id: true } });
    if (!exists) return key;
  }
  throw new AppError("INTERNAL_ERROR", { message: "Gagal membuat license key." });
}

export async function issueLicenseTx(
  tx: Tx,
  product: Pick<Product, "id" | "licenseRequired" | "maxActivations">,
  entitlement: Pick<Entitlement, "id">,
): Promise<LicenseKey | null> {
  if (!product.licenseRequired) return null;
  const existing = await tx.licenseKey.findFirst({ where: { entitlementId: entitlement.id } });
  if (existing) return existing;
  return tx.licenseKey.create({
    data: {
      id: newId(),
      productId: product.id,
      entitlementId: entitlement.id,
      key: await uniqueKey(tx),
      status: "active",
      maxActivations: product.maxActivations,
    },
  });
}

export interface LicenseVerification {
  valid: boolean;
  status?: string;
  activationsUsed?: number;
  maxActivations?: number;
  expiresAt?: string | null;
  reason?: "invalid" | "revoked" | "activation_limit";
}

export async function verifyLicense(input: {
  productSlug: string;
  key: string;
  instanceId: string;
  ip?: string | null;
}): Promise<LicenseVerification> {
  const product = await prisma.product.findUnique({ where: { slug: input.productSlug } });
  if (!product) return { valid: false, reason: "invalid" };

  const license = await prisma.licenseKey.findFirst({
    where: { productId: product.id, key: input.key.trim().toUpperCase() },
    include: { activations: true },
  });
  if (!license) return { valid: false, reason: "invalid" };
  if (license.status === "revoked") {
    return { valid: false, status: license.status, reason: "revoked" };
  }

  const sameInstance = license.activations.find(
    (activation) => activation.instanceId === input.instanceId,
  );
  if (sameInstance) {
    await prisma.licenseKey.update({
      where: { id: license.id },
      data: { lastVerifiedAt: new Date() },
    });
    return {
      valid: true,
      status: license.status,
      activationsUsed: license.activations.length,
      maxActivations: license.maxActivations,
      expiresAt: null,
    };
  }

  if (license.activations.length >= license.maxActivations) {
    return {
      valid: false,
      status: license.status,
      activationsUsed: license.activations.length,
      maxActivations: license.maxActivations,
      reason: "activation_limit",
    };
  }

  await prisma.$transaction([
    prisma.licenseActivation.create({
      data: {
        id: newId(),
        licenseId: license.id,
        instanceId: input.instanceId.slice(0, 200),
        ip: input.ip ?? null,
      },
    }),
    prisma.licenseKey.update({
      where: { id: license.id },
      data: { activationsUsed: { increment: 1 }, lastVerifiedAt: new Date() },
    }),
  ]);

  return {
    valid: true,
    status: license.status,
    activationsUsed: license.activations.length + 1,
    maxActivations: license.maxActivations,
    expiresAt: null,
  };
}
