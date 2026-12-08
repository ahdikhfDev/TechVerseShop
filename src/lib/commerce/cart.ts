import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { newId, randomToken } from "../ids";
import { isProduction } from "../env";
import { AppError } from "../errors";
import { computeTotals } from "../money";
import { findValidCoupon, couponLike, discountForCoupon, type CouponItem } from "../coupon";

export const CART_COOKIE = "tv_cart";

export const cartInclude = {
  items: {
    orderBy: { addedAt: "asc" },
    include: {
      product: {
        include: {
          category: true,
          prices: { where: { currency: "IDR", isActive: true }, take: 1 },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

export type CartPayload = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

function cartCookieOptions(maxAgeSeconds = 30 * 24 * 60 * 60) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function getOrCreateCart(userId?: string | null): Promise<CartPayload> {
  const store = await cookies();
  if (userId) {
    const existing = await prisma.cart.findUnique({ where: { userId }, include: cartInclude });
    if (existing && !(await dropIfExpired(existing))) return existing;
    const cart = await prisma.cart.create({
      data: {
        id: newId(),
        userId,
        currency: "IDR",
        expiresAt: new Date(Date.now() + 30 * 86400_000),
      },
      include: cartInclude,
    });
    return cart;
  }

  const sessionId = store.get(CART_COOKIE)?.value;
  if (sessionId) {
    const existing = await prisma.cart.findUnique({
      where: { sessionId },
      include: cartInclude,
    });
    if (existing && !(await dropIfExpired(existing))) return existing;
  }

  const nextSession = sessionId ?? randomToken(24);
  if (!sessionId) store.set(CART_COOKIE, nextSession, cartCookieOptions());
  const cart = await prisma.cart.create({
    data: {
      id: newId(),
      sessionId: nextSession,
      currency: "IDR",
      expiresAt: new Date(Date.now() + 30 * 86400_000),
    },
    include: cartInclude,
  });
  return cart;
}

export async function getExistingCart(userId?: string | null): Promise<CartPayload | null> {
  if (userId) {
    const cart = await prisma.cart.findUnique({ where: { userId }, include: cartInclude });
    if (!cart) return null;
    return (await dropIfExpired(cart)) ? null : cart;
  }
  const store = await cookies();
  const sessionId = store.get(CART_COOKIE)?.value;
  if (!sessionId) return null;
  const cart = await prisma.cart.findUnique({ where: { sessionId }, include: cartInclude });
  if (!cart) return null;
  return (await dropIfExpired(cart)) ? null : cart;
}

async function dropIfExpired(cart: CartPayload): Promise<boolean> {
  if (cart.expiresAt.getTime() < Date.now()) {
    await prisma.cart.delete({ where: { id: cart.id } }).catch(() => undefined);
    return true;
  }
  return false;
}

export async function cartCount(userId?: string | null): Promise<number> {
  try {
    const cart = await getExistingCart(userId);
    return cart?.items.length ?? 0;
  } catch {
    return 0;
  }
}

export function priceOf(cart: CartPayload, item: CartPayload["items"][number]): number {
  return item.product.prices[0]?.amount ?? item.priceSnapshot;
}

export async function addCartItem(productId: string, userId?: string | null) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { prices: { where: { currency: "IDR", isActive: true }, take: 1 } },
  });
  if (!product || product.status !== "published") throw new AppError("PRODUCT_NOT_AVAILABLE");
  const price = product.prices[0]?.amount;
  if (!price) throw new AppError("PRODUCT_NOT_AVAILABLE", { message: "Harga produk belum tersedia." });

  const cart = await getOrCreateCart(userId);
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { id: newId(), cartId: cart.id, productId, priceSnapshot: price },
    update: {},
  });
  await prisma.cart.update({
    where: { id: cart.id },
    data: { updatedAt: new Date(), expiresAt: new Date(Date.now() + 30 * 86400_000) },
  });
  return getOrCreateCart(userId);
}

export async function removeCartItem(productId: string, userId?: string | null) {
  const cart = await getOrCreateCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  return getOrCreateCart(userId);
}

export async function applyCoupon(code: string, userId?: string | null) {
  const cart = await getOrCreateCart(userId);
  const items: CouponItem[] = cart.items.map((item) => ({
    productId: item.productId,
    categoryId: item.product.categoryId,
    price: priceOf(cart, item),
    title: item.product.title,
  }));
  if (items.length === 0) throw new AppError("CART_EMPTY");
  const coupon = await findValidCoupon(code, items);
  if (!coupon) throw new AppError("COUPON_INVALID");
  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: coupon.code } });
  return getOrCreateCart(userId);
}

export async function removeCoupon(userId?: string | null) {
  const cart = await getOrCreateCart(userId);
  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
  return getOrCreateCart(userId);
}

export async function clearCart(cartId: string): Promise<void> {
  await prisma.cartItem.deleteMany({ where: { cartId } });
  await prisma.cart.update({ where: { id: cartId }, data: { couponCode: null } });
}

export async function mergeGuestCart(userId: string): Promise<void> {
  const store = await cookies();
  const sessionId = store.get(CART_COOKIE)?.value;
  if (!sessionId) return;

  const guest = await prisma.cart.findUnique({ where: { sessionId }, include: { items: true } });
  if (!guest) return;

  const userCart =
    (await prisma.cart.findUnique({ where: { userId } })) ??
    (await prisma.cart.create({
      data: {
        id: newId(),
        userId,
        currency: "IDR",
        expiresAt: new Date(Date.now() + 30 * 86400_000),
      },
    }));

  for (const item of guest.items) {
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: userCart.id, productId: item.productId } },
      create: {
        id: newId(),
        cartId: userCart.id,
        productId: item.productId,
        priceSnapshot: item.priceSnapshot,
      },
      update: {},
    });
  }
  await prisma.cart.delete({ where: { id: guest.id } }).catch(() => undefined);
  store.delete(CART_COOKIE);
}

export interface SerializedCartItem {
  productId: string;
  slug: string;
  title: string;
  kind: string;
  coverUrl: string;
  categoryName: string;
  price: number;
  compareAtAmount: number | null;
  priceSnapshot: number;
  priceChanged: boolean;
  discount: number;
}

export interface SerializedCart {
  id: string;
  count: number;
  currency: string;
  items: SerializedCartItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  coupon: { code: string; discount: number } | null;
}

export async function serializeCart(cart: CartPayload): Promise<SerializedCart> {
  const items = cart.items.map((item) => {
    const price = priceOf(cart, item);
    return {
      productId: item.productId,
      slug: item.product.slug,
      title: item.product.title,
      kind: item.product.kind,
      coverUrl: item.product.coverUrl,
      categoryName: item.product.category.name,
      price,
      compareAtAmount: item.product.prices[0]?.compareAtAmount ?? null,
      priceSnapshot: item.priceSnapshot,
      priceChanged: price !== item.priceSnapshot,
      discount: 0,
    };
  });

  const couponItems: CouponItem[] = items.map((item) => ({
    productId: item.productId,
    categoryId: cart.items.find((cartItem) => cartItem.productId === item.productId)?.product.categoryId ?? "",
    price: item.price,
    title: item.title,
  }));

  let coupon = null as { code: string; discount: number } | null;
  let discountTotal = 0;
  if (cart.couponCode) {
    try {
      const found = await findValidCoupon(cart.couponCode, couponItems);
      if (found) {
        discountTotal = discountForCoupon(found, couponItems);
        coupon = { code: found.code, discount: discountTotal };
      }
    } catch {
      discountTotal = 0;
      coupon = null;
    }
  }

  const totals = computeTotals(
    items.map((item) => ({
      productId: item.productId,
      categoryId: "",
      price: item.price,
    })),
    null,
  );

  return {
    id: cart.id,
    count: items.length,
    currency: cart.currency,
    items: items.map((item) => ({
      ...item,
      discount: totals.discountTotal,
    })),
    subtotal: totals.subtotal,
    discountTotal,
    total: Math.max(0, totals.subtotal - discountTotal),
    coupon,
  };
}

export function couponFromCart(cart: CartPayload) {
  return cart.couponCode ? { code: cart.couponCode } : null;
}

export { couponLike };
