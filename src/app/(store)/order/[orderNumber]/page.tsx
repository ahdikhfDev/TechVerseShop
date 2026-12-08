import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  KeyRound,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { DownloadButton } from "@/components/store/download-button";
import { OrderAccessForm } from "@/components/store/order-access-form";
import { PaymentCountdown } from "@/components/store/payment-countdown";
import { SimulatePaymentButton, RetryPaymentButton } from "@/components/store/payment-actions";
import { CopyButton } from "@/components/store/copy-button";
import { getCurrentUser } from "@/lib/auth/session";
import { hasOrderAccessFromCookies } from "@/lib/auth/order-access";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanKind, humanStatus } from "@/lib/format";
import { midtransMock } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Detail pesanan", robots: { index: false } };

const STATUS = {
  pending_payment: {
    label: "Menunggu pembayaran",
    icon: Clock3,
    classes: "border-amber-200 bg-amber-50 text-amber-900",
    hint: "Selesaikan pembayaran sebelum waktu habis. Akses aktif otomatis setelah pembayaran terkonfirmasi.",
  },
  fulfilled: {
    label: "Selesai",
    icon: CheckCircle2,
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
    hint: "Pembayaran diterima. Akses produk, file, dan lisensi sudah aktif.",
  },
  cancelled: {
    label: "Dibatalkan",
    icon: XCircle,
    classes: "border-line bg-mist text-ink",
    hint: "Pesanan ini dibatalkan. Buat pesanan baru jika masih ingin membeli.",
  },
  expired: {
    label: "Kedaluwarsa",
    icon: Clock3,
    classes: "border-line bg-mist text-ink",
    hint: "Batas waktu pembayaran habis. Produk belum dibeli.",
  },
  refunded: {
    label: "Refund",
    icon: RotateCcw,
    classes: "border-blue-200 bg-blue-50 text-blue-900",
    hint: "Pesanan telah direfund. Akses produk mengikuti kebijakan refund.",
  },
  partially_refunded: {
    label: "Refund sebagian",
    icon: RotateCcw,
    classes: "border-blue-200 bg-blue-50 text-blue-900",
    hint: "Sebagian pembayaran telah direfund.",
  },
} as const;

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ mockPayment?: string }>;
}) {
  const { orderNumber } = await params;
  const { mockPayment } = await searchParams;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: {
        include: {
          product: true,
          plan: true,
          entitlements: {
            include: {
              product: true,
              licenseKeys: { orderBy: { createdAt: "asc" } },
            },
          },
        },
      },
      payments: { orderBy: { attempt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      subscription: { include: { plan: true } },
      coupon: true,
    },
  });
  if (!order) notFound();

  const user = await getCurrentUser();
  const cookieAccess = await hasOrderAccessFromCookies(orderNumber);
  const isStaff = user?.role === "admin" || user?.role === "support";
  const allowed =
    cookieAccess ||
    isStaff ||
    Boolean(user && (order.userId === user.id || order.email.toLowerCase() === user.email.toLowerCase()));

  if (!allowed) {
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-md rounded-[1.4rem] border border-line bg-white p-7">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <KeyRound className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Buka pesanan {orderNumber}</h1>
          <OrderAccessForm orderNumber={orderNumber} />
          <p className="mt-4 text-center text-[11px] text-muted">
            Punya akun?{" "}
            <Link href={`/masuk?next=/order/${orderNumber}`} className="font-semibold text-brand hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const status = STATUS[order.status] ?? STATUS.cancelled;
  const StatusIcon = status.icon;
  const paidPayment = order.payments.find((payment) => payment.status === "paid");
  const pendingPayment = order.payments.find((payment) => payment.status === "pending");
  const entitlements = order.items.flatMap((item) =>
    item.entitlements.map((entitlement) => ({ entitlement, item })),
  );
  const refundRequested = order.refunds.find((refund) => refund.status === "requested" || refund.status === "approved");
  const isSubscription = order.kind === "subscription";

  return (
    <div className="container-page py-8 md:py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Pesanan</p>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="font-display text-[28px] font-bold tracking-tight md:text-[34px]">
              {order.orderNumber}
            </h1>
            <CopyButton value={order.orderNumber} />
          </div>
          <p className="mt-1 text-[12px] text-muted">
            Dibuat {formatDateTime(order.createdAt)} WIB · {order.email}
          </p>
        </div>
        <Badge variant={order.status === "fulfilled" ? "green" : order.status === "pending_payment" ? "amber" : "outline"} className="px-3 py-1 text-[11px]">
          {humanStatus(order.status)}
        </Badge>
      </div>

      {mockPayment === "1" && order.status === "pending_payment" && midtransMock ? (
        <Alert variant="info" className="mt-5" title="Mode demo Midtrans">
          Pembayaran asli tidak dipanggil. Gunakan tombol simulasi di bawah untuk menandai pesanan
          sebagai dibayar dan mengaktifkan akses.
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <section className={`rounded-2xl border p-5 ${status.classes}`}>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/70">
                <StatusIcon className="size-5" />
              </span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[16px] font-bold">{status.label}</h2>
                  {order.status === "pending_payment" ? (
                    <PaymentCountdown expiresAt={order.expiresAt.toISOString()} />
                  ) : null}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed opacity-80">{status.hint}</p>
                {order.status === "pending_payment" ? (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    {pendingPayment?.snapRedirectUrl ? (
                      <Button asChild size="lg" className="flex-1">
                        <a href={pendingPayment.snapRedirectUrl}>
                          Lanjutkan pembayaran <ArrowRight />
                        </a>
                      </Button>
                    ) : null}
                    {midtransMock ? (
                      <div className="flex-1">
                        <SimulatePaymentButton orderNumber={order.orderNumber} />
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {order.status === "pending_payment" && !midtransMock ? (
                  <div className="mt-3">
                    <RetryPaymentButton orderNumber={order.orderNumber} />
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          {refundRequested ? (
            <Alert variant="warning" title={`Refund ${humanStatus(refundRequested.status).toLowerCase()}`}>
              Permintaan refund sebesar {formatIDR(refundRequested.amount)} sedang ditinjau. Support
              akan menghubungi kamu lewat email.
            </Alert>
          ) : null}

          <section className="rounded-2xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-[15px] font-bold">Produk</h2>
              <span className="text-[11.5px] text-muted">{order.items.length} item</span>
            </div>
            <div className="divide-y divide-line">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4 p-4">
                  {item.product ? (
                     
                    <img src={item.product.coverUrl} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-ink text-lime">
                      <PackageCheck className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {item.productKind ? humanKind(item.productKind) : "All-Access"}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[13.5px] font-semibold">
                      {item.product ? (
                        <Link href={`/produk/${item.product.slug}`} className="hover:text-brand">
                          {item.titleSnapshot}
                        </Link>
                      ) : (
                        item.titleSnapshot
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      Akses permanen · {item.downloadLimit ?? 5} unduhan per tautan
                    </p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold">{formatIDR(item.price - item.discount)}</p>
                </div>
              ))}
            </div>
          </section>

          {isSubscription && order.subscription ? (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-[15px] font-bold">Langganan All-Access</h2>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mist p-4">
                <div>
                  <p className="text-[13px] font-semibold">{order.subscription.plan.name}</p>
                  <p className="text-[11.5px] text-muted">
                    Aktif sampai {formatDateTime(order.subscription.currentPeriodEnd)} WIB
                  </p>
                </div>
                <Badge variant={order.subscription.status === "active" ? "green" : "outline"}>
                  {humanStatus(order.subscription.status)}
                </Badge>
              </div>
              <Button asChild className="mt-3" variant="outline">
                <Link href="/library">
                  <BookOpen /> Buka katalog All-Access
                </Link>
              </Button>
            </section>
          ) : null}

          {order.status === "fulfilled" && entitlements.length > 0 ? (
            <section className="rounded-2xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-bold">Akses & unduhan</h2>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Tautan dibuat baru setiap kali kamu menekan unduh.
                  </p>
                </div>
                <Download className="size-4 text-muted" />
              </div>
              <div className="divide-y divide-line">
                {entitlements.map(({ entitlement }) => (
                  <div key={entitlement.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        { }
                        <img
                          src={entitlement.product.coverUrl}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-[13px] font-semibold">{entitlement.product.title}</p>
                          <p className="mt-0.5 text-[10.5px] text-muted">
                            {humanKind(entitlement.product.kind)} · v{entitlement.product.version}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {entitlement.product.kind === "course" ? (
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/library/${entitlement.product.slug}`}>
                              <BookOpen /> Buka course
                            </Link>
                          </Button>
                        ) : null}
                        <DownloadButton
                          productId={entitlement.productId}
                          orderNumber={order.orderNumber}
                          label="Unduh"
                          size="sm"
                        />
                      </div>
                    </div>
                    {entitlement.licenseKeys.length > 0 ? (
                      <div className="mt-3 space-y-1.5 rounded-xl bg-mist p-3">
                        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-muted">
                          <KeyRound className="size-3.5" /> License key
                        </p>
                        {entitlement.licenseKeys.map((license) => (
                          <div key={license.id} className="flex flex-wrap items-center gap-2">
                            <code className="rounded bg-white px-2 py-1 font-mono text-[11.5px] font-semibold">
                              {license.key}
                            </code>
                            <CopyButton value={license.key} />
                            <span className="text-[10px] text-muted">
                              {license.activationsUsed}/{license.maxActivations} aktivasi ·{" "}
                              {humanStatus(license.status)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {order.status === "fulfilled" && entitlements.length === 0 ? (
            <Alert variant="success" title="Pesanan selesai">
              Akses untuk pesanan ini sudah tercatat di akunmu. Buka library untuk melihat seluruh
              produk.
            </Alert>
          ) : null}
        </div>

        <aside>
          <div className="sticky top-32 space-y-4">
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-[15px] font-bold">Ringkasan pembayaran</h2>
              <dl className="mt-4 space-y-2.5 text-[12.5px]">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd>{formatIDR(order.subtotal)}</dd>
                </div>
                {order.discountTotal > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Diskon {order.coupon?.code ? `(${order.coupon.code})` : ""}</dt>
                    <dd className="font-semibold">-{formatIDR(order.discountTotal)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-line pt-2.5">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-display text-[20px] font-bold">{formatIDR(order.total)}</dd>
                </div>
              </dl>
              <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-[11.5px]">
                <p className="flex justify-between gap-3">
                  <span className="text-muted">Metode</span>
                  <span className="font-medium">{paidPayment?.method ?? pendingPayment?.method ?? "Midtrans"}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-muted">Dibayar</span>
                  <span className="font-medium">
                    {paidPayment?.paidAt ? formatDateTime(paidPayment.paidAt) : "—"}
                  </span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-muted">Email</span>
                  <span className="truncate font-medium">{order.email}</span>
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <Link href={`/order/${order.orderNumber}/invoice`}>
                  <FileText /> Lihat invoice
                </Link>
              </Button>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5">
              <p className="flex items-center gap-2 text-[12.5px] font-semibold">
                <ShieldCheck className="size-4 text-emerald-600" /> Pembelian aman
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                Semua file disimpan privat. Akses bisa dipulihkan lewat akun atau email pesanan.
              </p>
              <Link
                href={`/bantuan?order=${order.orderNumber}`}
                className="mt-3 inline-flex text-[11.5px] font-semibold text-brand hover:underline"
              >
                Butuh bantuan untuk pesanan ini
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
