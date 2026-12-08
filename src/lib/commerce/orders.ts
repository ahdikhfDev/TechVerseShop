import type { Prisma } from "@prisma/client";
import {
  OrderStatus,
  PaymentStatus,
  type Coupon,
  type Order,
  type OrderItem,
} from "@prisma/client";
import { prisma, transaction, type Tx } from "../db";
import { AppError } from "../errors";
import { env } from "../env";
import { formatDate } from "../date";
import { computeTotals, type CouponLike } from "../money";
import { newId, generateOrderNumber, randomToken, sha256 } from "../ids";
import { getSettings } from "../settings";
import { enqueueEmail } from "../email";
import { createSnapTransaction, getTransactionStatus, isMock, verifySignature, providerOrderId } from "../payments/midtrans";
import { issueLicenseTx } from "./licenses";
import { audit } from "../audit";
import type { CartPayload } from "./cart";

export interface CheckoutInput {
  email: string;
  name: string;
  phone?: string | null;
  couponCode?: string | null;
  createAccount?: boolean;
  password?: string | null;
  acceptTerms: boolean;
  cartId: string;
  userId?: string | null;
}

export interface Quote {
  subtotal: number;
  discountTotal: number;
  total: number;
  coupon: { code: string; discount: number } | null;
  priceChanged: boolean;
  items: Array<{
    productId: string;
    title: string;
    price: number;
    priceSnapshot: number;
    categoryId: string;
  }>;
}

export interface FulfillmentGrant {
  productTitle: string;
  fileLabel: string;
  token: string;
  expiresAt: Date;
  maxDownloads: number;
}

export interface FulfillmentLicense {
  productTitle: string;
  key: string;
}

export interface FulfillmentResult {
  grants: FulfillmentGrant[];
  licenses: FulfillmentLicense[];
}

function couponLike(coupon: Coupon): CouponLike {
  return {
    type: coupon.type,
    value: coupon.value,
    scope: coupon.scope,
    productId: coupon.productId,
    categoryId: coupon.categoryId,
  };
}

async function validateCouponTx(
  tx: Tx,
  code: string | null | undefined,
  items: Array<{ productId: string; categoryId: string; price: number; title: string }>,
  now: Date,
): Promise<Coupon | null> {
  if (!code?.trim()) return null;
  const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon || !coupon.isActive) throw new AppError("COUPON_INVALID");
  if (coupon.startsAt > now) throw new AppError("COUPON_INVALID", { message: "Kupon belum aktif." });
  if (coupon.endsAt < now) throw new AppError("COUPON_INVALID", { message: "Kupon sudah kedaluwarsa." });
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) throw new AppError("COUPON_EXHAUSTED");
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  if (coupon.minSubtotal !== null && subtotal < coupon.minSubtotal) {
    throw new AppError("COUPON_INVALID", { message: "Minimal belanja belum terpenuhi." });
  }
  const eligible = items.filter(
    (item) =>
      coupon.scope === "all" ||
      (coupon.scope === "product" && item.productId === coupon.productId) ||
      (coupon.scope === "category" && item.categoryId === coupon.categoryId),
  );
  if (!eligible.length) throw new AppError("COUPON_INVALID", { message: "Kupon tidak berlaku untuk produk ini." });
  return coupon;
}

function quoteFrom(
  items: Array<{ productId: string; title: string; categoryId: string; price: number; priceSnapshot: number }>,
  coupon: Coupon | null,
): Quote {
  const totals = computeTotals(items, coupon ? couponLike(coupon) : null);
  const priceChanged = items.some((item) => item.price !== item.priceSnapshot);
  return {
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    total: totals.total,
    coupon: coupon ? { code: coupon.code, discount: totals.discountTotal } : null,
    priceChanged,
    items,
  };
}

async function loadCartOrThrow(cartId: string, userId?: string | null): Promise<CartPayload> {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        orderBy: { addedAt: "asc" },
        include: {
          product: {
            include: { category: true, prices: { where: { currency: "IDR", isActive: true }, take: 1 } },
          },
        },
      },
    },
  });
  if (!cart) throw new AppError("CART_EMPTY");
  if (userId && cart.userId && cart.userId !== userId) throw new AppError("FORBIDDEN");
  if (!userId && cart.userId) throw new AppError("FORBIDDEN");
  return cart;
}

export async function quoteCart(cart: CartPayload, now = new Date()): Promise<Quote> {
  const items = cart.items.map((item) => {
    if (item.product.status !== "published") throw new AppError("PRODUCT_NOT_AVAILABLE");
    const price = item.product.prices[0]?.amount;
    if (!price) throw new AppError("PRODUCT_NOT_AVAILABLE", { message: "Harga produk tidak tersedia." });
    return {
      productId: item.productId,
      title: item.product.title,
      categoryId: item.product.categoryId,
      price,
      priceSnapshot: item.priceSnapshot,
    };
  });
  const coupon = await validateCouponTx(
    prisma as unknown as Tx,
    cart.couponCode,
    items,
    now,
  );
  return quoteFrom(items, coupon);
}

async function generateUniqueOrderNumber(tx: Tx): Promise<string> {
  for (let i = 0; i < 10; i += 1) {
    const number = generateOrderNumber();
    const exists = await tx.order.findUnique({ where: { orderNumber: number }, select: { id: true } });
    if (!exists) return number;
  }
  throw new AppError("INTERNAL_ERROR", { message: "Gagal membuat nomor order." });
}

function requestHashForInput(input: CheckoutInput): string {
  return sha256(
    JSON.stringify({
      email: input.email.toLowerCase(),
      name: input.name.trim(),
      phone: input.phone ?? "",
      coupon: input.couponCode ?? "",
    }),
  );
}

export interface CreateOrderResult {
  orderNumber: string;
  status: OrderStatus;
  total: number;
  paymentUrl: string | null;
  providerUnavailable: boolean;
  replayed: boolean;
  fulfillment?: FulfillmentResult;
}

export async function createOrder(
  input: CheckoutInput,
  idempotencyKey: string,
): Promise<CreateOrderResult> {
  if (!input.acceptTerms) throw new AppError("VALIDATION_ERROR", { message: "Setujui syarat dan lisensi." });
  if (idempotencyKey.length < 8) throw new AppError("VALIDATION_ERROR", { message: "Idempotency-Key wajib." });

  const existing = await prisma.order.findUnique({
    where: { idempotencyKey },
    include: { payments: { orderBy: { attempt: "desc" } } },
  });
  if (existing) {
    if (existing.requestHash && existing.requestHash !== requestHashForInput(input)) {
      throw new AppError("IDEMPOTENCY_CONFLICT");
    }
    const payment = existing.payments[0];
    return {
      orderNumber: existing.orderNumber,
      status: existing.status,
      total: existing.total,
      paymentUrl: payment?.snapRedirectUrl ?? null,
      providerUnavailable: false,
      replayed: true,
    };
  }

  const cart = await loadCartOrThrow(input.cartId, input.userId);
  if (cart.items.length === 0) throw new AppError("CART_EMPTY");
  const settings = await getSettings();
  const now = new Date();
  const requestHash = requestHashForInput(input);

  const created = await transaction(async (tx) => {
    const cartNow = await tx.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                category: true,
                prices: { where: { currency: "IDR", isActive: true }, take: 1 },
              },
            },
          },
        },
      },
    });
    if (!cartNow || cartNow.items.length === 0) throw new AppError("CART_EMPTY");

    const items = cartNow.items.map((item) => {
      if (item.product.status !== "published") throw new AppError("PRODUCT_NOT_AVAILABLE");
      const price = item.product.prices[0]?.amount;
      if (!price) throw new AppError("PRODUCT_NOT_AVAILABLE", { message: "Harga produk tidak tersedia." });
      if (price !== item.priceSnapshot) {
        throw new AppError("PRICE_CHANGED", {
          message: "Harga produk berubah. Muat ulang keranjang untuk melihat total terbaru.",
        });
      }
      return {
        productId: item.productId,
        title: item.product.title,
        categoryId: item.product.categoryId,
        price,
        priceSnapshot: item.priceSnapshot,
        kind: item.product.kind,
        licenseRequired: item.product.licenseRequired,
        downloadLimit: item.product.downloadLimit,
        included: item.product.includedInSubscription,
      };
    });

    const coupon = await validateCouponTx(tx, input.couponCode ?? cartNow.couponCode, items, now);
    const quote = quoteFrom(items, coupon);
    if (quote.total < 0) throw new AppError("VALIDATION_ERROR");
    if (quote.priceChanged) throw new AppError("PRICE_CHANGED");
    const itemDiscounts = computeTotals(
      items.map((item) => ({
        productId: item.productId,
        categoryId: item.categoryId,
        price: item.price,
      })),
      coupon ? couponLike(coupon) : null,
    ).itemDiscounts;

    const orderNumber = await generateUniqueOrderNumber(tx);
    const order = await tx.order.create({
      data: {
        id: newId(),
        orderNumber,
        userId: input.userId ?? null,
        email: input.email.toLowerCase(),
        name: input.name,
        phone: input.phone ?? null,
        kind: "product",
        status: "pending_payment",
        currency: "IDR",
        subtotal: quote.subtotal,
        discountTotal: quote.discountTotal,
        total: quote.total,
        couponId: coupon?.id ?? null,
        idempotencyKey,
        requestHash,
        expiresAt: new Date(now.getTime() + settings.orderExpiryMinutes * 60_000),
        items: {
          create: items.map((item) => ({
            id: newId(),
            itemType: "product",
            productId: item.productId,
            titleSnapshot: item.title,
            productKind: item.kind,
            price: item.price,
            discount: itemDiscounts[item.productId] ?? 0,
            licenseRequired: item.licenseRequired,
            downloadLimit: item.downloadLimit,
            includedInSubscriptionSnapshot: item.included,
          })),
        },
      },
    });

    if (coupon) {
      await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      await tx.couponRedemption.create({
        data: {
          id: newId(),
          couponId: coupon.id,
          orderId: order.id,
          userId: input.userId ?? null,
          email: input.email.toLowerCase(),
        },
      });
    }

    let paymentId: string | null = null;
    if (quote.total > 0) {
      const payment = await tx.payment.create({
        data: {
          id: newId(),
          orderId: order.id,
          provider: "midtrans",
          providerOrderId: providerOrderId(orderNumber, 1),
          attempt: 1,
          amount: quote.total,
          status: "pending",
          expiresAt: order.expiresAt,
        },
      });
      paymentId = payment.id;
    }

    await tx.cartItem.deleteMany({ where: { cartId: cartNow.id } });
    await tx.cart.update({ where: { id: cartNow.id }, data: { couponCode: null } });

    await audit(
      {
        actorUserId: input.userId ?? null,
        action: "order.create",
        entityType: "order",
        entityId: order.id,
        after: {
          orderNumber,
          total: quote.total,
          discount: quote.discountTotal,
          coupon: coupon?.code ?? null,
        },
      },
      tx,
    );

    let fulfillment: FulfillmentResult | undefined;
    if (quote.total === 0) {
      await tx.payment.create({
        data: {
          id: newId(),
          orderId: order.id,
          provider: "midtrans",
          providerOrderId: providerOrderId(orderNumber, 1),
          attempt: 1,
          amount: 0,
          status: "paid",
          paidAt: now,
          expiresAt: order.expiresAt,
        },
      });
      fulfillment = await fulfillOrderTx(tx, order.id, now);
    }

    return { order, paymentId, fulfillment };
  });

  let paymentUrl: string | null = null;
  let providerUnavailable = false;
  if (created.order.total > 0) {
    const snap = await createSnapForOrder(created.order.id).catch((error) => {
      providerUnavailable = true;
      if (error instanceof AppError && error.code === "ORDER_EXPIRED") throw error;
      return null;
    });
    paymentUrl = snap?.snapRedirectUrl ?? null;
  }

  if (created.fulfillment) {
    await enqueueFulfillmentEmails(created.order.orderNumber, created.fulfillment);
  }

  return {
    orderNumber: created.order.orderNumber,
    status: created.order.status,
    total: created.order.total,
    paymentUrl,
    providerUnavailable,
    replayed: false,
    fulfillment: created.fulfillment,
  };
}

export async function createSubscriptionOrder(
  userId: string,
  planId: string,
  idempotencyKey: string,
  acceptTerms: boolean,
): Promise<CreateOrderResult> {
  if (!acceptTerms) throw new AppError("VALIDATION_ERROR", { message: "Setujui syarat dan lisensi." });
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey },
    include: { payments: { orderBy: { attempt: "desc" } } },
  });
  if (existing) {
    return {
      orderNumber: existing.orderNumber,
      status: existing.status,
      total: existing.total,
      paymentUrl: existing.payments[0]?.snapRedirectUrl ?? null,
      providerUnavailable: false,
      replayed: true,
    };
  }
  const [user, plan, settings] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.subscriptionPlan.findUnique({ where: { id: planId } }),
    getSettings(),
  ]);
  if (!user) throw new AppError("UNAUTHORIZED");
  if (!user.emailVerifiedAt) throw new AppError("SUBSCRIPTION_REQUIRED", {
    message: "Verifikasi email dulu sebelum membeli All-Access.",
  });
  if (!plan?.isActive) throw new AppError("NOT_FOUND", { message: "Plan tidak tersedia." });

  const created = await transaction(async (tx) => {
    const orderNumber = await generateUniqueOrderNumber(tx);
    const order = await tx.order.create({
      data: {
        id: newId(),
        orderNumber,
        userId,
        email: user.email,
        name: user.name,
        phone: user.phone,
        kind: "subscription",
        status: "pending_payment",
        subtotal: plan.price,
        discountTotal: 0,
        total: plan.price,
        idempotencyKey,
        requestHash: sha256(`subscription:${planId}:${userId}`),
        expiresAt: new Date(Date.now() + settings.orderExpiryMinutes * 60_000),
        items: {
          create: {
            id: newId(),
            itemType: "plan",
            planId: plan.id,
            titleSnapshot: plan.name,
            price: plan.price,
            includedInSubscriptionSnapshot: true,
          },
        },
        payments: {
          create: {
            id: newId(),
            provider: "midtrans",
            providerOrderId: providerOrderId(orderNumber, 1),
            attempt: 1,
            amount: plan.price,
            status: "pending",
            expiresAt: new Date(Date.now() + settings.orderExpiryMinutes * 60_000),
          },
        },
      },
    });
    await audit(
      {
        actorUserId: userId,
        action: "order.create_subscription",
        entityType: "order",
        entityId: order.id,
        after: { orderNumber, planId, total: plan.price },
      },
      tx,
    );
    return order;
  });

  const snap = await createSnapForOrder(created.id).catch(() => null);
  return {
    orderNumber: created.orderNumber,
    status: created.status,
    total: created.total,
    paymentUrl: snap?.snapRedirectUrl ?? null,
    providerUnavailable: !snap,
    replayed: false,
  };
}

export async function createSnapForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, payments: { where: { status: "pending" }, orderBy: { attempt: "desc" } } },
  });
  if (!order) throw new AppError("NOT_FOUND");
  if (order.status === "expired") throw new AppError("ORDER_EXPIRED");
  if (order.status !== "pending_payment") {
    return order.payments[0] ?? null;
  }
  const payment = order.payments[0];
  if (!payment) throw new AppError("PAYMENT_NOT_FOUND");
  if (payment.snapRedirectUrl) return payment;

  try {
    const snap = await createSnapTransaction({
      orderNumber: order.orderNumber,
      attempt: payment.attempt,
      amount: payment.amount,
      customer: {
        name: order.name,
        email: order.email,
        phone: order.phone,
      },
      items: order.items.map((item) => ({
        id: item.productId ?? item.planId ?? item.id,
        name: item.titleSnapshot,
        price: item.price - item.discount,
      })),
    });
    return prisma.payment.update({
      where: { id: payment.id },
      data: {
        snapToken: snap.token,
        snapRedirectUrl: snap.redirectUrl,
        rawPayload: snap.raw as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("PAYMENT_PROVIDER_UNAVAILABLE");
  }
}

async function activateSubscriptionTx(
  tx: Tx,
  order: { userId: string | null; id: string; orderNumber: string },
  planId: string,
) {
  if (!order.userId) throw new AppError("SUBSCRIPTION_REQUIRED");
  const plan = await tx.subscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan) throw new AppError("NOT_FOUND");
  const days = plan.interval === "yearly" ? 365 : 30;
  const now = new Date();
  const existing = await tx.subscription.findFirst({
    where: { userId: order.userId },
    orderBy: { currentPeriodEnd: "desc" },
  });

  let subscription;
  if (existing && existing.status !== "expired" && existing.currentPeriodEnd > now) {
    const newEnd = new Date(existing.currentPeriodEnd.getTime() + days * 86_400_000);
    subscription = await tx.subscription.update({
      where: { id: existing.id },
      data: {
        planId,
        status: "active",
        cancelAtPeriodEnd: false,
        cancelledAt: null,
        currentPeriodEnd: newEnd,
      },
    });
  } else {
    subscription = existing
      ? await tx.subscription.update({
          where: { id: existing.id },
          data: {
            planId,
            status: "active",
            cancelAtPeriodEnd: false,
            cancelledAt: null,
            startedAt: now,
            currentPeriodStart: now,
            currentPeriodEnd: new Date(now.getTime() + days * 86_400_000),
          },
        })
      : await tx.subscription.create({
          data: {
            id: newId(),
            userId: order.userId,
            planId,
            status: "active",
            currentPeriodStart: now,
            currentPeriodEnd: new Date(now.getTime() + days * 86_400_000),
            startedAt: now,
          },
        });
  }
  await tx.order.update({ where: { id: order.id }, data: { subscriptionId: subscription.id } });
  return subscription;
}

const productWithFiles = {
  include: {
    releases: {
      where: { isDefault: true, status: "active" },
      take: 1,
      include: { files: { orderBy: { sortOrder: "asc" as const } } },
    },
    bundleItems: {
      include: {
        includedProduct: {
          include: {
            releases: {
              where: { isDefault: true, status: "active" },
              take: 1,
              include: { files: { orderBy: { sortOrder: "asc" as const } } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductDefaultArgs;

type ProductWithFiles = Prisma.ProductGetPayload<typeof productWithFiles>;

async function grantForProduct(
  tx: Tx,
  product: ProductWithFiles,
  entitlementId: string,
  settings: Awaited<ReturnType<typeof getSettings>>,
  sourceType: "purchase" | "bundle" | "manual",
): Promise<FulfillmentGrant[]> {
  const grants: FulfillmentGrant[] = [];
  const files = product.releases[0]?.files ?? [];
  if (files.length > 0) {
    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + settings.grantTtlHours * 3_600_000);
    const maxDownloads = product.downloadLimit || settings.downloadLimit;
    await tx.downloadGrant.create({
      data: {
        id: newId(),
        entitlementId,
        tokenHash: sha256(token),
        expiresAt,
        maxDownloads,
        context: "email",
      },
    });
    grants.push({
      productTitle: product.title,
      fileLabel: files[0]?.label ?? product.title,
      token,
      expiresAt,
      maxDownloads,
    });
  }
  void sourceType;
  return grants;
}

async function entitleProduct(
  tx: Tx,
  order: Order,
  item: OrderItem,
  product: ProductWithFiles,
  sourceType: "purchase" | "bundle",
  settings: Awaited<ReturnType<typeof getSettings>>,
): Promise<FulfillmentResult> {
  const existing = await tx.entitlement.findUnique({
    where: { orderItemId_productId: { orderItemId: item.id, productId: product.id } },
  });
  const entitlement =
    existing ??
    (await tx.entitlement.create({
      data: {
        id: newId(),
        userId: order.userId,
        email: order.email,
        productId: product.id,
        sourceType,
        orderItemId: item.id,
        grantedAt: new Date(),
      },
    }));

  const license = await issueLicenseTx(tx, product, entitlement);
  const grants = await grantForProduct(tx, product, entitlement.id, settings, sourceType);
  return {
    grants,
    licenses: license ? [{ productTitle: product.title, key: license.key }] : [],
  };
}

async function fulfillOrderTx(tx: Tx, orderId: string, paidAt = new Date()): Promise<FulfillmentResult> {
  const settings = await getSettings();
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: { include: productWithFiles.include }, plan: true } },
    },
  });
  if (!order) throw new AppError("NOT_FOUND");
  if (order.status === "fulfilled") return { grants: [], licenses: [] };
  if (!["pending_payment", "fulfilled"].includes(order.status)) {
    throw new AppError("ORDER_ALREADY_FULFILLED");
  }

  await tx.order.update({
    where: { id: order.id },
    data: { status: "fulfilled", paidAt, fulfilledAt: paidAt },
  });

  const result: FulfillmentResult = { grants: [], licenses: [] };

  for (const item of order.items) {
    if (item.itemType === "plan" && item.planId && order.userId) {
      await activateSubscriptionTx(tx, order, item.planId);
      continue;
    }
    if (!item.productId || !item.product) continue;
    const product = item.product as ProductWithFiles;

    const main = await entitleProduct(tx, order, item, product, "purchase", settings);
    result.grants.push(...main.grants);
    result.licenses.push(...main.licenses);

    for (const bundleItem of product.bundleItems) {
      const included = bundleItem.includedProduct as ProductWithFiles;
      const includedResult = await entitleProduct(tx, order, item, included, "bundle", settings);
      result.grants.push(...includedResult.grants);
      result.licenses.push(...includedResult.licenses);
    }

    await tx.product.update({
      where: { id: product.id },
      data: { salesCount: { increment: 1 } },
    });
  }

  await audit(
    {
      actorUserId: null,
      action: "order.fulfilled",
      entityType: "order",
      entityId: order.id,
      after: {
        orderNumber: order.orderNumber,
        grants: result.grants.length,
        licenses: result.licenses.length,
      },
    },
    tx,
  );

  return result;
}

export async function enqueueFulfillmentEmails(
  orderNumber: string,
  result: FulfillmentResult,
): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order) return;
  const downloads = result.grants.map((grant) => ({
    label: `${grant.productTitle} · ${grant.fileLabel}`,
    url: `${env.APP_BASE_URL}/download/${grant.token}`,
    expiresAt: formatDate(grant.expiresAt, "d MMM yyyy HH.mm"),
    downloadsLeft: grant.maxDownloads,
  }));
  await enqueueEmail({
    to: order.email,
    template: "order_receipt",
    orderId: order.id,
    userId: order.userId,
    data: {
      name: order.name,
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({ title: item.titleSnapshot, price: item.price })),
      subtotal: order.subtotal,
      discount: order.discountTotal,
      total: order.total,
      orderUrl: `${env.APP_BASE_URL}/order/${order.orderNumber}`,
      invoiceUrl: `${env.APP_BASE_URL}/order/${order.orderNumber}/invoice`,
    },
  });
  if (downloads.length > 0 || result.licenses.length > 0) {
    await enqueueEmail({
      to: order.email,
      template: "download_ready",
      orderId: order.id,
      userId: order.userId,
      data: {
        name: order.name,
        orderNumber: order.orderNumber,
        downloads,
        licenses: result.licenses.map((license) => ({
          product: license.productTitle,
          key: license.key,
        })),
        libraryUrl: `${env.APP_BASE_URL}/library`,
      },
    });
  }
}

function mapMidtransStatus(status: string, fraud?: string): PaymentStatus | null {
  switch (status) {
    case "settlement":
      return "paid";
    case "capture":
      if (fraud === "accept") return "paid";
      if (fraud === "challenge") return "pending";
      return "failed";
    case "pending":
      return "pending";
    case "deny":
    case "cancel":
    case "failure":
      return "failed";
    case "expire":
      return "expired";
    case "refund":
      return "refunded";
    case "partial_refund":
      return "partially_refunded";
    default:
      return null;
  }
}

export interface ApplyPaymentResult {
  duplicateEvent?: boolean;
  fulfilled?: boolean;
  orphan?: boolean;
  duplicate?: boolean;
  needsReview?: boolean;
  fulfillment?: FulfillmentResult;
  orderNumber?: string;
}

export async function applyPaymentStatus(
  paymentId: string,
  target: PaymentStatus,
  meta: {
    eventId: string;
    eventType: string;
    method?: string | null;
    transactionId?: string | null;
    rawPayload?: unknown;
    paidAt?: Date;
    needsReview?: boolean;
  },
): Promise<ApplyPaymentResult> {
  const result = await transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });
    if (!payment?.providerOrderId) throw new AppError("PAYMENT_NOT_FOUND");

    const seenEvent = await tx.paymentEvent.findUnique({
      where: { providerEventId: meta.eventId },
      select: { id: true },
    });
    if (seenEvent) {
      return {
        result: { duplicateEvent: true, orderNumber: payment.order.orderNumber },
      };
    }

    await tx.paymentEvent.create({
      data: {
        id: newId(),
        paymentId: payment.id,
        providerOrderId: payment.providerOrderId,
        providerEventId: meta.eventId,
        eventType: meta.eventType,
        payload: (meta.rawPayload ?? {}) as Prisma.InputJsonValue,
        processedAt: new Date(),
      },
    });

    if (target === "paid") {
      const otherPaid = await tx.payment.count({
        where: { orderId: payment.orderId, status: "paid", id: { not: payment.id } },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "paid",
          method: meta.method ?? payment.method,
          providerTransactionId: meta.transactionId ?? null,
          paidAt: meta.paidAt ?? new Date(),
          rawPayload: (meta.rawPayload ?? payment.rawPayload) as Prisma.InputJsonValue,
          needsReview: payment.needsReview || Boolean(meta.needsReview),
        },
      });

      if (otherPaid > 0) {
        await tx.payment.update({ where: { id: payment.id }, data: { isDuplicate: true } });
        await createSystemRefundTx(tx, payment.orderId, payment.id, payment.amount, "Pembayaran ganda");
        return {
          result: { duplicate: true, orderNumber: payment.order.orderNumber },
        };
      }

      if (["expired", "cancelled"].includes(payment.order.status)) {
        await tx.payment.update({ where: { id: payment.id }, data: { isOrphan: true } });
        await createSystemRefundTx(tx, payment.orderId, payment.id, payment.amount, "Pembayaran setelah order tidak aktif");
        return { result: { orphan: true, orderNumber: payment.order.orderNumber } };
      }

      if (payment.order.status === "pending_payment") {
        const fulfillment = await fulfillOrderTx(tx, payment.orderId, meta.paidAt ?? new Date());
        return {
          result: { fulfilled: true, fulfillment, orderNumber: payment.order.orderNumber },
        };
      }

      await tx.payment.update({ where: { id: payment.id }, data: { isDuplicate: true } });
      return { result: { duplicate: true, orderNumber: payment.order.orderNumber } };
    }

    if (payment.status !== "paid") {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: target,
          rawPayload: (meta.rawPayload ?? payment.rawPayload) as Prisma.InputJsonValue,
          providerTransactionId: meta.transactionId ?? payment.providerTransactionId,
          needsReview: payment.needsReview || Boolean(meta.needsReview),
        },
      });
    }
    return { result: { needsReview: Boolean(meta.needsReview), orderNumber: payment.order.orderNumber } };
  });

  if (result.result.fulfillment) {
    await enqueueFulfillmentEmails(
      result.result.orderNumber as string,
      result.result.fulfillment,
    );
  }
  return result.result;
}

async function createSystemRefundTx(
  tx: Tx,
  orderId: string,
  paymentId: string,
  amount: number,
  reason: string,
) {
  const existing = await tx.refund.aggregate({
    where: { paymentId, status: { in: ["requested", "approved", "processed"] } },
    _sum: { amount: true },
  });
  const used = existing._sum.amount ?? 0;
  const remaining = amount - used;
  if (remaining <= 0) return;
  await tx.refund.create({
    data: {
      id: newId(),
      orderId,
      paymentId,
      amount: remaining,
      reason,
      status: "requested",
      requestedBy: "system",
    },
  });
}

export async function processMidtransNotification(payload: Record<string, unknown>) {
  const orderId = String(payload.order_id ?? "");
  const statusCode = String(payload.status_code ?? "");
  const grossAmount = String(payload.gross_amount ?? "");
  const signature = String(payload.signature_key ?? "");
  if (!orderId || !statusCode || !grossAmount || !signature) {
    throw new AppError("UNAUTHORIZED", { message: "Signature webhook tidak valid." });
  }
  if (
    !verifySignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey: signature,
    })
  ) {
    throw new AppError("UNAUTHORIZED", { message: "Signature webhook tidak valid." });
  }

  const payment = await prisma.payment.findUnique({ where: { providerOrderId: orderId } });
  if (!payment) throw new AppError("PAYMENT_NOT_FOUND");
  if (Math.round(Number(grossAmount)) !== payment.amount) {
    await prisma.payment.update({ where: { id: payment.id }, data: { needsReview: true } });
    await audit({
      action: "payment.amount_mismatch",
      entityType: "payment",
      entityId: payment.id,
      after: { expected: payment.amount, received: Number(grossAmount) },
    });
    return { status: "amount_mismatch" as const };
  }

  const target = mapMidtransStatus(
    String(payload.transaction_status),
    payload.fraud_status ? String(payload.fraud_status) : undefined,
  );
  if (!target) return { status: "ignored" as const };

  const eventId = [
    String(payload.transaction_id ?? orderId),
    String(payload.transaction_status ?? ""),
    statusCode,
    String(payload.fraud_status ?? ""),
  ].join(":");

  const result = await applyPaymentStatus(payment.id, target, {
    eventId,
    eventType: "midtrans.notification",
    method: payload.payment_type ? String(payload.payment_type) : null,
    transactionId: payload.transaction_id ? String(payload.transaction_id) : null,
    rawPayload: payload,
    paidAt: payload.settlement_time
      ? new Date(`${String(payload.settlement_time).replace(" ", "T")}+07:00`)
      : new Date(),
    needsReview: target === "pending" && payload.fraud_status === "challenge",
  });

  return { status: "ok" as const, ...result };
}

export async function settleMockPayment(orderNumber: string) {
  if (!isMock()) throw new AppError("FORBIDDEN", { message: "Simulasi hanya tersedia di demo." });
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payments: { where: { status: "pending" }, orderBy: { attempt: "desc" } } },
  });
  if (!order) throw new AppError("NOT_FOUND");
  if (order.status === "expired") throw new AppError("ORDER_EXPIRED");
  if (order.status === "fulfilled") return { status: "ok" as const };
  const payment = order.payments[0];
  if (!payment) throw new AppError("PAYMENT_NOT_FOUND");
  return applyPaymentStatus(payment.id, "paid", {
    eventId: `mock:${payment.id}:${Date.now()}`,
    eventType: "midtrans.mock",
    method: "qris",
    transactionId: `mock-${payment.id}`,
    rawPayload: { mock: true },
    paidAt: new Date(),
  });
}

export async function retryPayment(orderNumber: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payments: { orderBy: { attempt: "desc" } }, items: true },
  });
  if (!order) throw new AppError("NOT_FOUND");
  if (order.status === "expired") throw new AppError("ORDER_EXPIRED");
  if (order.status !== "pending_payment") return { paymentUrl: null, status: order.status };
  const pending = order.payments.find((payment) => payment.status === "pending");
  if (pending?.snapRedirectUrl) return { paymentUrl: pending.snapRedirectUrl, status: order.status };
  if (pending) {
    const updated = await createSnapForOrder(order.id);
    return { paymentUrl: updated?.snapRedirectUrl ?? null, status: order.status };
  }
  const attempts = order.payments[0]?.attempt ?? 0;
  if (attempts >= 3) throw new AppError("PAYMENT_PROVIDER_UNAVAILABLE", {
    message: "Batas percobaan pembayaran tercapai. Hubungi support.",
  });
  const attempt = attempts + 1;
  const payment = await prisma.payment.create({
    data: {
      id: newId(),
      orderId: order.id,
      provider: "midtrans",
      providerOrderId: providerOrderId(orderNumber, attempt),
      attempt,
      amount: order.total,
      status: "pending",
      expiresAt: order.expiresAt,
    },
  });
  const updated = await createSnapForOrder(order.id);
  void payment;
  return { paymentUrl: updated?.snapRedirectUrl ?? null, status: order.status };
}

export async function cancelOrder(orderId: string, actorUserId: string, reason: string) {
  await transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError("NOT_FOUND");
    if (order.status !== "pending_payment") throw new AppError("REFUND_NOT_ALLOWED", { message: "Hanya order pending yang bisa dibatalkan." });
    await tx.order.update({
      where: { id: order.id },
      data: { status: "cancelled", cancelledAt: new Date(), notes: reason },
    });
    await tx.payment.updateMany({
      where: { orderId: order.id, status: "pending" },
      data: { status: "expired" },
    });
    await audit(
      {
        actorUserId,
        action: "order.cancel",
        entityType: "order",
        entityId: order.id,
        after: { reason },
      },
      tx,
    );
  });
}

export async function expireOrders(now = new Date()): Promise<number> {
  const expired = await prisma.order.findMany({
    where: { status: "pending_payment", expiresAt: { lte: now } },
    select: { id: true },
    take: 100,
  });
  let count = 0;
  for (const order of expired) {
    await transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id: order.id, status: "pending_payment", expiresAt: { lte: now } },
        data: { status: "expired" },
      });
      if (!changed.count) return;
      await tx.payment.updateMany({
        where: { orderId: order.id, status: "pending" },
        data: { status: "expired" },
      });
      await audit({ action: "order.expire", entityType: "order", entityId: order.id, after: { by: "worker" } }, tx);
      count += 1;
    });
  }
  return count;
}

export async function reconcilePendingPayments(now = new Date()) {
  if (isMock()) return 0;
  const cutoff = new Date(now.getTime() - 10 * 60_000);
  const payments = await prisma.payment.findMany({
    where: { status: "pending", providerOrderId: { not: null }, createdAt: { lt: cutoff } },
    take: 20,
  });
  let changed = 0;
  for (const payment of payments) {
    try {
      const status = await getTransactionStatus(payment.providerOrderId as string);
      if (!status) continue;
      if (Math.round(Number(status.gross_amount ?? 0)) !== payment.amount) {
        await prisma.payment.update({ where: { id: payment.id }, data: { needsReview: true } });
        continue;
      }
      const target = mapMidtransStatus(status.transaction_status, status.fraud_status);
      if (!target) continue;
      const eventId = `reconcile:${status.transaction_id ?? payment.providerOrderId}:${status.transaction_status}:${status.status_code ?? ""}`;
      const result = await applyPaymentStatus(payment.id, target, {
        eventId,
        eventType: "midtrans.reconcile",
        method: status.payment_type ?? null,
        transactionId: status.transaction_id ?? null,
        rawPayload: status,
        paidAt: status.settlement_time ? new Date(`${status.settlement_time.replace(" ", "T")}+07:00`) : new Date(),
      });
      if (!result.duplicateEvent) changed += 1;
    } catch {
      // Next run retries.
    }
  }
  return changed;
}
