"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { newId, slugify } from "@/lib/ids";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { updateSettings } from "@/lib/settings";
import { approveRefund, processRefund, rejectRefund } from "@/lib/commerce/refunds";
import { cancelOrder } from "@/lib/commerce/orders";
import { retryEmailLog } from "@/lib/email";
import { getSettings } from "@/lib/settings";

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function number(form: FormData, key: string, fallback = 0): number {
  const value = Number(String(form.get(key) ?? "").replace(/[^\d-]/g, ""));
  return Number.isFinite(value) ? value : fallback;
}

function flag(form: FormData, key: string): boolean {
  const value = form.get(key);
  return value === "on" || value === "true" || value === "1";
}

function jakartaDate(value: string, fallback: Date): Date {
  if (!value) return fallback;
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) ? `${value}:00+07:00` : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function go(path: string, message: string, type: "ok" | "error" = "ok"): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${type}=${encodeURIComponent(message)}`);
}

function back(form: FormData, fallback: string): string {
  const target = text(form, "redirectTo");
  return target.startsWith("/admin") ? target : fallback;
}

export async function saveProductAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const backPath = back(form, id ? `/admin/produk/${id}` : "/admin/produk");
  const title = text(form, "title");
  if (title.length < 3) go(backPath, "Judul minimal 3 karakter.", "error");
  const slug = slugify(text(form, "slug") || title);
  const price = number(form, "price");
  if (price < 0) go(backPath, "Harga tidak valid.", "error");
  const categoryId = text(form, "categoryId");
  if (!categoryId) go(backPath, "Kategori wajib dipilih.", "error");
  const status = ["draft", "published", "archived"].includes(text(form, "status"))
    ? (text(form, "status") as "draft" | "published" | "archived")
    : "draft";
  const kind = text(form, "kind");
  if (!["template", "preset", "ebook", "course", "software", "bundle"].includes(kind)) {
    go(backPath, "Tipe produk tidak valid.", "error");
  }

  const duplicate = await prisma.product.findFirst({
    where: { slug, ...(id ? { id: { not: id } } : {}) },
    select: { id: true },
  });
  if (duplicate) go(backPath, "Slug sudah dipakai produk lain.", "error");

  const data = {
    title,
    slug,
    kind: kind as "template" | "preset" | "ebook" | "course" | "software" | "bundle",
    categoryId,
    shortDescription: text(form, "shortDescription") || title.slice(0, 150),
    description: text(form, "description") || `<p>${title}</p>`,
    coverUrl: text(form, "coverUrlCustom") || text(form, "coverUrl") || "/covers/aurora-ui-kit.svg",
    version: text(form, "version") || "1.0.0",
    includedInSubscription: flag(form, "includedInSubscription"),
    licenseRequired: flag(form, "licenseRequired"),
    maxActivations: Math.max(1, number(form, "maxActivations", 3)),
    downloadLimit: Math.max(1, number(form, "downloadLimit", 5)),
    featured: flag(form, "featured"),
    status,
    seoTitle: text(form, "seoTitle") || null,
    seoDescription: text(form, "seoDescription") || null,
    ...(status === "published" ? { publishedAt: new Date() } : {}),
  };

  let productId = id;
  try {
    if (id) {
      await prisma.product.update({ where: { id }, data });
      await prisma.productPrice.upsert({
        where: { productId_currency: { productId: id, currency: "IDR" } },
        create: {
          id: newId(),
          productId: id,
          currency: "IDR",
          amount: price,
          compareAtAmount: number(form, "compareAt") || null,
          isActive: true,
        },
        update: { amount: price, compareAtAmount: number(form, "compareAt") || null, isActive: true },
      });
    } else {
      const created = await prisma.product.create({
        data: {
          id: newId(),
          ...data,
          prices: {
            create: {
              id: newId(),
              currency: "IDR",
              amount: price,
              compareAtAmount: number(form, "compareAt") || null,
              isActive: true,
            },
          },
        },
      });
      productId = created.id;
    }
  } catch (error) {
    go(backPath, error instanceof Error ? error.message : "Gagal menyimpan produk.", "error");
  }

  await audit({
    actorUserId: user.id,
    action: id ? "product.update" : "product.create",
    entityType: "product",
    entityId: productId,
    after: { title, slug, status, price },
  });
  revalidatePath("/", "layout");
  go(`/admin/produk/${productId}`, "Produk disimpan.");
}

export async function setProductStatusAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const status = text(form, "status");
  if (!id || !["draft", "published", "archived"].includes(status)) {
    go("/admin/produk", "Aksi tidak valid.", "error");
  }
  await prisma.product.update({
    where: { id },
    data: {
      status: status as "draft" | "published" | "archived",
      ...(status === "published" ? { publishedAt: new Date() } : {}),
    },
  });
  await audit({
    actorUserId: user.id,
    action: `product.${status}`,
    entityType: "product",
    entityId: id,
  });
  revalidatePath("/", "layout");
  go(back(form, "/admin/produk"), `Status produk diubah ke ${status}.`);
}

export async function setFeaturedAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const featured = flag(form, "featured");
  await prisma.product.update({ where: { id }, data: { featured } });
  await audit({ actorUserId: user.id, action: "product.featured", entityType: "product", entityId: id, after: { featured } });
  revalidatePath("/", "layout");
  go(back(form, "/admin/produk"), featured ? "Produk dijadikan pilihan." : "Label pilihan dihapus.");
}

export async function saveCouponAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const code = text(form, "code").toUpperCase();
  const type = text(form, "type");
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) go("/admin/kupon", "Kode kupon tidak valid.", "error");
  if (!["percent", "fixed"].includes(type)) go("/admin/kupon", "Tipe kupon tidak valid.", "error");
  const scope = ["all", "product", "category"].includes(text(form, "scope"))
    ? (text(form, "scope") as "all" | "product" | "category")
    : "all";

  const data = {
    code,
    type: type as "percent" | "fixed",
    value: Math.max(0, number(form, "value")),
    minSubtotal: number(form, "minSubtotal") || null,
    maxUses: number(form, "maxUses") || null,
    startsAt: jakartaDate(text(form, "startsAt"), new Date()),
    endsAt: jakartaDate(text(form, "endsAt"), new Date(Date.now() + 30 * 86_400_000)),
    scope,
    productId: scope === "product" ? text(form, "productId") || null : null,
    categoryId: scope === "category" ? text(form, "categoryId") || null : null,
    isActive: flag(form, "isActive"),
  };

  try {
    if (id) {
      await prisma.coupon.update({ where: { id }, data });
    } else {
      await prisma.coupon.create({ data: { id: newId(), ...data } });
    }
  } catch {
    go("/admin/kupon", "Kode kupon mungkin sudah dipakai.", "error");
  }
  await audit({ actorUserId: user.id, action: id ? "coupon.update" : "coupon.create", entityType: "coupon", entityId: id || code, after: { code } });
  go("/admin/kupon", "Kupon disimpan.");
}

export async function toggleCouponAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const isActive = flag(form, "isActive");
  await prisma.coupon.update({ where: { id }, data: { isActive } });
  await audit({ actorUserId: user.id, action: "coupon.toggle", entityType: "coupon", entityId: id, after: { isActive } });
  go("/admin/kupon", isActive ? "Kupon diaktifkan." : "Kupon dinonaktifkan.");
}

export async function saveCollectionAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const title = text(form, "title");
  if (!title) go("/admin/koleksi", "Judul koleksi wajib.", "error");
  const slug = slugify(text(form, "slug") || title);
  const productIds = form.getAll("productIds").map((value) => String(value));
  const data = {
    title,
    slug,
    description: text(form, "description") || null,
    coverUrl: text(form, "coverUrl") || null,
    sortOrder: number(form, "sortOrder"),
    isActive: flag(form, "isActive"),
  };

  try {
    const collection = id
      ? await prisma.collection.update({ where: { id }, data })
      : await prisma.collection.create({ data: { id: newId(), ...data } });
    await prisma.collectionProduct.deleteMany({ where: { collectionId: collection.id } });
    if (productIds.length) {
      await prisma.collectionProduct.createMany({
        data: productIds.map((productId, index) => ({
          collectionId: collection.id,
          productId,
          sortOrder: index,
        })),
      });
    }
    await audit({ actorUserId: user.id, action: id ? "collection.update" : "collection.create", entityType: "collection", entityId: collection.id });
    revalidatePath("/koleksi");
    revalidatePath(`/koleksi/${collection.slug}`);
    revalidatePath("/");
    go("/admin/koleksi", "Koleksi disimpan.");
  } catch {
    go("/admin/koleksi", "Gagal menyimpan koleksi. Cek slug unik.", "error");
  }
}

export async function saveBannerAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const data = {
    eyebrow: text(form, "eyebrow") || null,
    title: text(form, "title"),
    subtitle: text(form, "subtitle") || null,
    ctaLabel: text(form, "ctaLabel") || "Lihat",
    ctaUrl: text(form, "ctaUrl") || "/produk",
    imageUrl: text(form, "imageUrl") || null,
    backgroundColor: text(form, "backgroundColor") || "#C60108",
    sortOrder: number(form, "sortOrder"),
    isActive: flag(form, "isActive"),
  };
  if (!data.title) go("/admin/banner", "Judul banner wajib.", "error");
  if (id) await prisma.banner.update({ where: { id }, data });
  else await prisma.banner.create({ data: { id: newId(), ...data } });
  await audit({ actorUserId: user.id, action: id ? "banner.update" : "banner.create", entityType: "banner", entityId: id || data.title });
  revalidatePath("/");
  go("/admin/banner", "Banner disimpan.");
}

export async function deleteBannerAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  await prisma.banner.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorUserId: user.id, action: "banner.delete", entityType: "banner", entityId: id });
  revalidatePath("/");
  go("/admin/banner", "Banner dihapus.");
}

export async function approveRefundAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  await approveRefund(id, user.id, text(form, "notes") || undefined);
  go("/admin/refund", "Refund disetujui.");
}

export async function rejectRefundAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  await rejectRefund(id, user.id, text(form, "notes") || "Ditolak admin");
  go("/admin/refund", "Refund ditolak.");
}

export async function processRefundAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  try {
    const result = await processRefund(id, user.id, text(form, "notes") || undefined);
    go("/admin/refund", result.already ? "Refund sudah diproses." : "Refund diproses dan akses dicabut.");
  } catch (error) {
    go("/admin/refund", error instanceof AppError ? error.message : "Gagal memproses refund.", "error");
  }
}

export async function cancelOrderAction(form: FormData) {  const user = await requireStaff();
  const id = text(form, "id");
  try {
    await cancelOrder(id, user.id, text(form, "reason") || "Dibatalkan staff");
    revalidatePath("/admin/pesanan");
    go(`/admin/pesanan/${id}`, "Pesanan dibatalkan.");
  } catch (error) {
    go(`/admin/pesanan/${id}`, error instanceof AppError ? error.message : "Gagal membatalkan.", "error");
  }
}

export async function addOrderNoteAction(form: FormData) {
  const user = await requireStaff();
  const id = text(form, "id");
  const note = text(form, "note");
  await prisma.order.update({
    where: { id },
    data: { notes: note || null },
  });
  await audit({ actorUserId: user.id, action: "order.note", entityType: "order", entityId: id, after: { note } });
  go(`/admin/pesanan/${id}`, "Catatan disimpan.");
}

export async function createRefundAction(form: FormData) {
  const user = await requireAdmin();
  const orderId = text(form, "orderId");
  const amount = number(form, "amount");
  const reason = text(form, "reason") || "Diminta melalui admin";
  const payment = await prisma.payment.findFirst({
    where: { orderId, status: { in: ["paid", "partially_refunded"] } },
    orderBy: { attempt: "desc" },
  });
  if (!payment) go(`/admin/pesanan/${orderId}`, "Pembayaran lunas tidak ditemukan.", "error");
  if (amount <= 0 || amount > payment.amount) {
    go(`/admin/pesanan/${orderId}`, "Nominal refund tidak valid.", "error");
  }
  const used = await prisma.refund.aggregate({
    where: { paymentId: payment.id, status: { in: ["requested", "approved", "processed"] } },
    _sum: { amount: true },
  });
  if ((used._sum.amount ?? 0) + amount > payment.amount) {
    go(`/admin/pesanan/${orderId}`, "Total refund melebihi pembayaran.", "error");
  }
  await prisma.refund.create({
    data: {
      id: newId(),
      orderId,
      paymentId: payment.id,
      amount,
      reason,
      status: "requested",
      requestedBy: user.email,
    },
  });
  await audit({ actorUserId: user.id, action: "refund.create", entityType: "order", entityId: orderId, after: { amount, reason } });
  go(`/admin/pesanan/${orderId}`, "Permintaan refund dibuat. Proses di halaman Refund.");
}

export async function revokeEntitlementAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const reason = text(form, "reason") || "Dicabut admin";
  const entitlement = await prisma.entitlement.findUnique({ where: { id } });
  if (!entitlement) go("/admin/pesanan", "Entitlement tidak ditemukan.", "error");
  const now = new Date();
  await prisma.$transaction([
    prisma.entitlement.update({ where: { id }, data: { revokedAt: now, revokeReason: reason } }),
    prisma.downloadGrant.updateMany({ where: { entitlementId: id }, data: { revokedAt: now } }),
    prisma.licenseKey.updateMany({ where: { entitlementId: id }, data: { status: "revoked", revokedAt: now } }),
  ]);
  await audit({ actorUserId: user.id, action: "entitlement.revoke", entityType: "entitlement", entityId: id, after: { reason } });
  go(back(form, "/admin/pesanan"), "Akses produk dicabut.");
}

export async function revokeLicenseAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  await prisma.licenseKey.update({
    where: { id },
    data: { status: "revoked", revokedAt: new Date() },
  });
  await audit({ actorUserId: user.id, action: "license.revoke", entityType: "license", entityId: id });
  go(back(form, "/admin/lisensi"), "Lisensi dicabut.");
}

export async function resetLicenseActivationsAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  await prisma.$transaction([
    prisma.licenseActivation.deleteMany({ where: { licenseId: id } }),
    prisma.licenseKey.update({ where: { id }, data: { activationsUsed: 0 } }),
  ]);
  await audit({ actorUserId: user.id, action: "license.reset_activations", entityType: "license", entityId: id });
  go(back(form, "/admin/lisensi"), "Aktivasi lisensi direset.");
}

export async function toggleUserActiveAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const isActive = flag(form, "isActive");
  await prisma.user.update({ where: { id }, data: { isActive } });
  await prisma.session.deleteMany({ where: { userId: id } }).catch(() => undefined);
  await audit({ actorUserId: user.id, action: "user.toggle_active", entityType: "user", entityId: id, after: { isActive } });
  go(back(form, `/admin/pelanggan/${id}`), isActive ? "Akun diaktifkan." : "Akun dinonaktifkan.");
}

export async function grantEntitlementAction(form: FormData) {
  const user = await requireAdmin();
  const userId = text(form, "userId");
  const productId = text(form, "productId");
  if (!userId || !productId) go(back(form, "/admin/pelanggan"), "Pilih pelanggan dan produk.", "error");
  const customer = await prisma.user.findUnique({ where: { id: userId } });
  if (!customer) go(back(form, "/admin/pelanggan"), "Pelanggan tidak ditemukan.", "error");
  const existing = await prisma.entitlement.findFirst({
    where: { userId, productId, sourceType: "manual", revokedAt: null },
  });
  if (existing) go(back(form, `/admin/pelanggan/${userId}`), "Akses manual sudah ada.", "error");
  await prisma.entitlement.create({
    data: {
      id: newId(),
      userId,
      email: customer.email,
      productId,
      sourceType: "manual",
      grantedAt: new Date(),
    },
  });
  await audit({ actorUserId: user.id, action: "entitlement.grant", entityType: "user", entityId: userId, after: { productId } });
  go(back(form, `/admin/pelanggan/${userId}`), "Akses produk diberikan.");
}

export async function retryEmailAction(form: FormData) {
  await requireStaff();
  const id = text(form, "id");
  await retryEmailLog(id);
  go(back(form, "/admin/email"), "Email masuk antrean ulang.");
}

export async function savePlanAction(form: FormData) {
  const user = await requireAdmin();
  const id = text(form, "id");
  const price = number(form, "price");
  if (!id || price <= 0) go("/admin/langganan", "Harga plan tidak valid.", "error");
  await prisma.subscriptionPlan.update({
    where: { id },
    data: { price, isActive: flag(form, "isActive"), name: text(form, "name") },
  });
  await audit({ actorUserId: user.id, action: "plan.update", entityType: "plan", entityId: id, after: { price } });
  go("/admin/langganan", "Plan diperbarui.");
}

export async function updateSettingsAction(form: FormData) {
  const user = await requireAdmin();
  const current = await getSettings();
  if (!current) throw new AppError("INTERNAL_ERROR");
  await updateSettings(
    {
      storeName: text(form, "storeName"),
      tagline: text(form, "tagline"),
      supportEmail: text(form, "supportEmail"),
      downloadLimit: Math.max(1, number(form, "downloadLimit", 5)),
      grantTtlHours: Math.max(1, number(form, "grantTtlHours", 72)),
      orderExpiryMinutes: Math.max(5, number(form, "orderExpiryMinutes", 60)),
      graceDays: Math.max(0, number(form, "graceDays", 3)),
      newsletterEnabled: flag(form, "newsletterEnabled"),
      subscriptionReminderH3: flag(form, "subscriptionReminderH3"),
      subscriptionReminderH1: flag(form, "subscriptionReminderH1"),
      licenseText: text(form, "licenseText") || current.licenseText,
    },
    user.id,
  );
  await audit({ actorUserId: user.id, action: "settings.update", entityType: "settings", entityId: "store" });
  revalidatePath("/", "layout");
  go("/admin/pengaturan", "Pengaturan disimpan.");
}

export async function noopAction() {
  await requireStaff();
}
