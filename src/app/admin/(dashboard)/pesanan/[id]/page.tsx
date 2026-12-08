import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink, KeyRound, ReceiptText, RotateCcw, XCircle } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDateTime, formatDate } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus, humanKind } from "@/lib/format";
import {
  addOrderNoteAction,
  cancelOrderAction,
  createRefundAction,
  revokeEntitlementAction,
  retryEmailAction,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin pesanan detail", robots: { index: false } };

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      items: {
        include: {
          product: { select: { slug: true, title: true, coverUrl: true } },
          plan: true,
          entitlements: {
            include: { product: { select: { title: true, slug: true } }, licenseKeys: true },
          },
        },
      },
      payments: { orderBy: { attempt: "asc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      coupon: true,
      subscription: { include: { plan: true } },
      emailLogs: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!order) notFound();

  const paid = order.payments.find((payment) => payment.status === "paid");
  const refunded = order.refunds
    .filter((refund) => refund.status === "processed")
    .reduce((sum, refund) => sum + refund.amount, 0);
  const requested = order.refunds
    .filter((refund) => refund.status === "requested" || refund.status === "approved")
    .reduce((sum, refund) => sum + refund.amount, 0);
  const remaining = (paid?.amount ?? order.total) - refunded - requested;

  return (
    <div>
      <div className="mb-3">
        <Link href="/admin/pesanan" className="flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" /> Semua pesanan
        </Link>
      </div>
      <AdminPageHeader
        eyebrow="Detail pesanan"
        title={order.orderNumber}
        description={`${formatDateTime(order.createdAt)} WIB · ${order.email} · ${order.items.length} item`}
        action={
          <div className="flex items-center gap-2">
            <Badge variant={order.status === "fulfilled" ? "green" : order.status === "pending_payment" ? "amber" : "outline"} className="self-center">
              <StatusDot status={order.status} /> {humanStatus(order.status)}
            </Badge>
            <Button asChild variant="outline" size="sm">
              <Link href={`/order/${order.orderNumber}`}>
                Halaman pembeli <ExternalLink />
              </Link>
            </Button>
          </div>
        }
      />
      <AdminFlash ok={ok} error={error} />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Panel title="Item pesanan">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[11.5px]">
                <thead className="bg-mist/40 text-[9.5px] uppercase tracking-[0.1em] text-muted">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Produk</th>
                    <th className="px-3 py-2 font-semibold">Tipe</th>
                    <th className="px-3 py-2 text-right font-semibold">Harga</th>
                    <th className="px-3 py-2 text-right font-semibold">Diskon</th>
                    <th className="px-4 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{item.titleSnapshot}</p>
                        <p className="text-[9.5px] text-muted">{item.product?.slug ?? item.plan?.slug ?? "—"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{item.productKind ? humanKind(item.productKind) : "Langganan"}</td>
                      <td className="px-3 py-2.5 text-right">{formatIDR(item.price)}</td>
                      <td className="px-3 py-2.5 text-right text-muted">{item.discount ? `-${formatIDR(item.discount)}` : "—"}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatIDR(item.price - item.discount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Pembayaran">
            {order.payments.length === 0 ? (
              <p className="px-4 py-6 text-[11.5px] text-muted">Belum ada pembayaran.</p>
            ) : (
              <div className="divide-y divide-line">
                {order.payments.map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[11px]">
                    <div>
                      <p className="font-semibold">
                        Attempt {payment.attempt} · {formatIDR(payment.amount)}
                        {payment.isDuplicate ? <Badge variant="red" className="ml-2">duplikat</Badge> : null}
                        {payment.isOrphan ? <Badge variant="amber" className="ml-2">orphan</Badge> : null}
                        {payment.needsReview ? <Badge variant="amber" className="ml-2">review</Badge> : null}
                      </p>
                      <p className="text-[9.5px] text-muted">
                        {payment.providerOrderId ?? "—"} · {payment.method ?? "metode belum dipilih"} ·{" "}
                        {payment.paidAt ? formatDateTime(payment.paidAt) : "belum dibayar"}
                      </p>
                    </div>
                    <Badge variant={payment.status === "paid" ? "green" : payment.status === "pending" ? "amber" : "outline"}>
                      <StatusDot status={payment.status} /> {humanStatus(payment.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Refund" action={isAdmin ? undefined : <Badge variant="outline">Hanya admin</Badge>}>
            {order.refunds.length === 0 ? (
              <p className="px-4 py-6 text-[11.5px] text-muted">Belum ada refund.</p>
            ) : (
              <div className="divide-y divide-line">
                {order.refunds.map((refund) => (
                  <div key={refund.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[11px]">
                    <div>
                      <p className="font-semibold">{formatIDR(refund.amount)} · {refund.reason}</p>
                      <p className="text-[9.5px] text-muted">
                        Diminta oleh {refund.requestedBy} · {formatDateTime(refund.createdAt)}
                        {refund.notes ? ` · ${refund.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={refund.status === "processed" ? "green" : refund.status === "rejected" ? "red" : "amber"}>
                        {humanStatus(refund.status)}
                      </Badge>
                      <Link href="/admin/refund" className="text-[10px] font-semibold text-brand hover:underline">Kelola</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {isAdmin && paid && remaining > 0 ? (
              <form action={createRefundAction} className="border-t border-line p-4">
                <input type="hidden" name="orderId" value={order.id} />
                <p className="text-[11px] font-semibold">Buat permintaan refund</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-[140px_1fr_auto]">
                  <Input name="amount" type="number" min={1} max={remaining} defaultValue={remaining} placeholder="Nominal" />
                  <Input name="reason" placeholder="Alasan refund" required />
                  <Button type="submit" size="sm" variant="outline"><RotateCcw /> Buat</Button>
                </div>
                <p className="mt-1 text-[9.5px] text-muted">Maksimal {formatIDR(remaining)} (sisa yang belum direfund).</p>
              </form>
            ) : null}
          </Panel>

          <Panel title="Entitlement & lisensi">
            <div className="divide-y divide-line">
              {order.items.flatMap((item) => item.entitlements).length === 0 ? (
                <p className="px-4 py-6 text-[11.5px] text-muted">Belum ada entitlement (order belum lunas atau refund penuh).</p>
              ) : (
                order.items.flatMap((item) =>
                  item.entitlements.map((entitlement) => (
                    <div key={entitlement.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[11.5px] font-semibold">{entitlement.product.title}</p>
                          <p className="text-[9.5px] text-muted">
                            {entitlement.sourceType} · granted {formatDate(entitlement.grantedAt)}
                            {entitlement.revokedAt ? ` · dicabut: ${entitlement.revokeReason ?? "—"}` : ""}
                          </p>
                          {entitlement.licenseKeys.map((license) => (
                            <p key={license.id} className="mt-1 flex items-center gap-1 font-mono text-[10px] text-muted">
                              <KeyRound className="size-3" /> {license.key} · {license.activationsUsed}/{license.maxActivations} · {license.status}
                            </p>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={entitlement.revokedAt ? "red" : "green"}>
                            {entitlement.revokedAt ? "revoked" : "active"}
                          </Badge>
                          {isAdmin && !entitlement.revokedAt ? (
                            <form action={revokeEntitlementAction}>
                              <input type="hidden" name="id" value={entitlement.id} />
                              <input type="hidden" name="redirectTo" value={`/admin/pesanan/${order.id}`} />
                              <input type="hidden" name="reason" value="Dicabut manual dari detail pesanan" />
                              <button type="submit" className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[9.5px] font-semibold text-red-700 hover:bg-red-100">
                                Cabut akses
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  )),
                )
              )}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Ringkasan">
            <dl className="space-y-2 p-4 text-[11.5px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatIDR(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Diskon {order.coupon?.code ? `(${order.coupon.code})` : ""}</dt><dd>-{formatIDR(order.discountTotal)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{formatIDR(order.total)}</dd></div>
              <div className="flex justify-between text-muted"><dt>Refund diproses</dt><dd>{formatIDR(refunded)}</dd></div>
              {requested > 0 ? <div className="flex justify-between text-amber-700"><dt>Refund menunggu</dt><dd>{formatIDR(requested)}</dd></div> : null}
            </dl>
          </Panel>

          <Panel title="Pelanggan">
            <div className="p-4 text-[11.5px]">
              <p className="font-semibold">{order.name}</p>
              <p className="text-muted">{order.email}</p>
              {order.phone ? <p className="text-muted">{order.phone}</p> : null}
              {order.user ? (
                <Link href={`/admin/pelanggan/${order.user.id}`} className="mt-2 inline-block text-[10.5px] font-semibold text-brand hover:underline">
                  Lihat profil pelanggan →
                </Link>
              ) : (
                <p className="mt-2 text-[10px] text-muted">Guest checkout</p>
              )}
            </div>
          </Panel>

          <Panel title="Catatan internal">
            <form action={addOrderNoteAction} className="p-4">
              <input type="hidden" name="id" value={order.id} />
              <Label htmlFor="note">Catatan</Label>
              <Textarea id="note" name="note" rows={4} defaultValue={order.notes ?? ""} placeholder="Catatan untuk tim support…" />
              <Button type="submit" size="sm" variant="outline" className="mt-2 w-full">Simpan catatan</Button>
            </form>
          </Panel>

          <Panel title="Email transaksi">
            <div className="divide-y divide-line">
              {order.emailLogs.length === 0 ? (
                <p className="px-4 py-4 text-[11px] text-muted">Belum ada email.</p>
              ) : (
                order.emailLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-2 px-4 py-2 text-[10.5px]">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{log.subject ?? log.template}</p>
                      <p className="flex items-center gap-1 text-[9px] text-muted"><StatusDot status={log.status} /> {log.status} · {formatDate(log.createdAt, "d MMM HH.mm")}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Link href={`/api/admin/emails/${log.id}/preview`} target="_blank" className="rounded border border-line px-1.5 py-0.5 font-semibold hover:text-brand">
                        Preview
                      </Link>
                      <form action={retryEmailAction}>
                        <input type="hidden" name="id" value={log.id} />
                        <input type="hidden" name="redirectTo" value={`/admin/pesanan/${order.id}`} />
                        <button type="submit" className="rounded border border-line px-1.5 py-0.5 font-semibold hover:text-brand">Retry</button>
                      </form>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>

          {order.status === "pending_payment" ? (
            <Panel title="Batalkan pesanan" description="Hanya untuk order yang belum dibayar.">
              <form action={cancelOrderAction} className="p-4">
                <input type="hidden" name="id" value={order.id} />
                <Input name="reason" placeholder="Alasan pembatalan" />
                <Button type="submit" size="sm" variant="outline" className="mt-2 w-full text-brand border-brand/30">
                  <XCircle /> Batalkan
                </Button>
              </form>
            </Panel>
          ) : null}

          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-[10px] text-muted">
            <ReceiptText className="size-3.5" /> Semua aksi tercatat dengan aktor dan waktu.
          </div>
        </div>
      </div>
    </div>
  );
}
