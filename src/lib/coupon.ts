import type { Coupon } from "@prisma/client";
import { AppError } from "./errors";
import { couponDiscount, type CouponLike, type TotalsInputItem } from "./money";
import { prisma } from "./db";

export interface CouponItem extends TotalsInputItem {
  title: string;
}

export async function findValidCoupon(
  code: string | null | undefined,
  items: CouponItem[],
  options: { email?: string; now?: Date } = {},
): Promise<Coupon | null> {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon || !coupon.isActive) throw new AppError("COUPON_INVALID");

  const now = options.now ?? new Date();
  if (coupon.startsAt > now) throw new AppError("COUPON_INVALID", { message: "Kupon belum aktif." });
  if (coupon.endsAt < now) throw new AppError("COUPON_INVALID", { message: "Kupon sudah kedaluwarsa." });
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new AppError("COUPON_EXHAUSTED");
  }

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  if (coupon.minSubtotal !== null && subtotal < coupon.minSubtotal) {
    throw new AppError("COUPON_INVALID", {
      message: `Minimal belanja ${coupon.minSubtotal.toLocaleString("id-ID")} untuk memakai kupon ini.`,
    });
  }

  const eligible = items.filter(
    (item) =>
      coupon.scope === "all" ||
      (coupon.scope === "product" && item.productId === coupon.productId) ||
      (coupon.scope === "category" && item.categoryId === coupon.categoryId),
  );
  if (eligible.length === 0) {
    throw new AppError("COUPON_INVALID", {
      message: "Kupon ini tidak berlaku untuk produk di keranjang.",
    });
  }

  return coupon;
}

export function couponLike(coupon: Coupon): CouponLike {
  return {
    type: coupon.type,
    value: coupon.value,
    scope: coupon.scope,
    productId: coupon.productId,
    categoryId: coupon.categoryId,
  };
}

export function discountForCoupon(coupon: Coupon | null, items: CouponItem[]): number {
  if (!coupon) return 0;
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  return couponDiscount(subtotal, couponLike(coupon), items);
}
