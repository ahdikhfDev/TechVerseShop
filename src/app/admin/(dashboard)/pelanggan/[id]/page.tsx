import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, KeyRound, Sparkles, UserRound } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, StatusDot } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Label, Select } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanKind, humanStatus } from "@/lib/format";
import {
  grantEntitlementAction,
  revokeEntitlementAction,
  toggleUserActiveAction,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin pelanggan detail", robots: { index: false } };

export default async function AdminCustomerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const { ok, error } = await searchParams;

  const [customer, products] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 12,
          include: { items: { select: { id: true } } },
        },
        entitlements: {
          include: { product: { select: { id: true, title: true, kind: true, slug: true } }, licenseKeys: true },
          orderBy: { grantedAt: "desc" },
        },
        subscriptions: { include: { plan: true }, orderBy: { currentPeriodEnd: "desc" }, take: 3 },
        _count: { select: { sessions: true } },
      },
    }),
    prisma.product.findMany({ where: { status: "published" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
  ]);
  if (!customer) notFound();

  const spent = customer.orders
    .filter((order) => order.status === "fulfilled" || order.status === "partially_refunded")
    .reduce((sum, order) => sum + order.total, 0);
  const activeSubscription = customer.subscriptions.find(
    (subscription) => subscription.status === "active" && subscription.currentPeriodEnd > new Date(),
  );

  return (
    <div>
      <div className="mb-3">
        <Link href="/admin/pelanggan" className="flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" /> Semua pelanggan
        </Link>
      </div>
      <AdminPageHeader
        eyebrow="Profil pelanggan"
        title={customer.name}
        description={`${customer.email} · bergabung ${formatDate(customer.createdAt, "d MMMM yyyy")} · ${customer._count.sessions} sesi aktif`}
        action={
          <Badge variant={customer.isActive ? "green" : "red"} className="self-center">
            {customer.isActive ? "akun aktif" : "akun nonaktif"}
          </Badge>
        }
      />
      <AdminFlash ok={ok} error={error} />

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <StatCard label="Total belanja" value={formatIDR(spent)} icon={Sparkles} tone="ink" />
        <StatCard label="Pesanan" value={String(customer.orders.length)} hint="12 terakhir" />
        <StatCard label="Akses produk" value={String(customer.entitlements.filter((item) => !item.revokedAt).length)} />
        <StatCard
          label="Langganan"
          value={activeSubscription ? activeSubscription.plan.name : "—"}
          hint={activeSubscription ? `sampai ${formatDate(activeSubscription.currentPeriodEnd)}` : "tidak aktif"}
          tone={activeSubscription ? "lime" : "default"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Panel title="Pesanan">
            {customer.orders.length === 0 ? (
              <p className="px-4 py-6 text-[11.5px] text-muted">Belum ada pesanan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-[11px]">
                  <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                    <tr>
                      <th className="px-4 py-2 font-semibold">Pesanan</th>
                      <th className="px-3 py-2 font-semibold">Tanggal</th>
                      <th className="px-3 py-2 font-semibold">Total</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {customer.orders.map((order) => (
                      <tr key={order.id} className="hover:bg-mist/30">
                        <td className="px-4 py-2.5 font-medium">{order.orderNumber}</td>
                        <td className="px-3 py-2.5 text-muted">{formatDate(order.createdAt, "d MMM yyyy")}</td>
                        <td className="px-3 py-2.5">{formatIDR(order.total)}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={order.status === "fulfilled" ? "green" : order.status === "pending_payment" ? "amber" : "outline"}>
                            <StatusDot status={order.status} /> {humanStatus(order.status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link href={`/admin/pesanan/${order.id}`} className="text-[9.5px] font-semibold text-brand hover:underline">Detail</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Akses produk">
            <div className="divide-y divide-line">
              {customer.entitlements.length === 0 ? (
                <p className="px-4 py-6 text-[11.5px] text-muted">Belum ada entitlement.</p>
              ) : (
                customer.entitlements.map((entitlement) => (
                  <div key={entitlement.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5">
                    <div>
                      <p className="text-[11.5px] font-semibold">
                        {entitlement.product.title}{" "}
                        <span className="font-normal text-muted">· {humanKind(entitlement.product.kind)}</span>
                      </p>
                      <p className="text-[9.5px] text-muted">
                        {entitlement.sourceType} · {formatDate(entitlement.grantedAt)}
                        {entitlement.expiresAt ? ` · sampai ${formatDate(entitlement.expiresAt)}` : ""}
                        {entitlement.revokedAt ? ` · DICABUT: ${entitlement.revokeReason ?? "—"}` : ""}
                      </p>
                      {entitlement.licenseKeys.map((license) => (
                        <p key={license.id} className="mt-0.5 flex items-center gap-1 font-mono text-[9.5px] text-muted">
                          <KeyRound className="size-2.5" /> {license.key} · {license.status}
                        </p>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={entitlement.revokedAt ? "red" : "green"}>{entitlement.revokedAt ? "revoked" : "aktif"}</Badge>
                      {!entitlement.revokedAt ? (
                        <form action={revokeEntitlementAction}>
                          <input type="hidden" name="id" value={entitlement.id} />
                          <input type="hidden" name="redirectTo" value={`/admin/pelanggan/${customer.id}`} />
                          <input type="hidden" name="reason" value="Dicabut dari profil pelanggan" />
                          <button type="submit" className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[9px] font-semibold text-red-700 hover:bg-red-100">
                            Cabut
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Akun">
            <div className="space-y-2 p-4 text-[11.5px]">
              <p className="flex justify-between gap-3"><span className="text-muted">Email</span><span className="truncate font-medium">{customer.email}</span></p>
              <p className="flex justify-between gap-3"><span className="text-muted">Telepon</span><span>{customer.phone ?? "—"}</span></p>
              <p className="flex justify-between gap-3"><span className="text-muted">Verifikasi</span><span>{customer.emailVerifiedAt ? formatDate(customer.emailVerifiedAt) : "belum"}</span></p>
              <p className="flex justify-between gap-3"><span className="text-muted">Login terakhir</span><span>{customer.lastLoginAt ? formatDateTime(customer.lastLoginAt) : "—"}</span></p>
              <p className="flex justify-between gap-3"><span className="text-muted">Newsletter</span><span>{customer.newsletterOptIn ? "opt-in" : "opt-out"}</span></p>
            </div>
            <form action={toggleUserActiveAction} className="border-t border-line p-4">
              <input type="hidden" name="id" value={customer.id} />
              <input type="hidden" name="isActive" value={customer.isActive ? "false" : "true"} />
              <input type="hidden" name="redirectTo" value={`/admin/pelanggan/${customer.id}`} />
              <Button type="submit" size="sm" variant="outline" className="w-full">
                <UserRound /> {customer.isActive ? "Nonaktifkan akun" : "Aktifkan akun"}
              </Button>
              <p className="mt-1 text-[9px] text-muted">Menonaktifkan akun mengakhiri semua sesi aktif.</p>
            </form>
          </Panel>

          <Panel title="Beri akses manual" description="Untuk kompensasi atau kasus khusus.">
            <form action={grantEntitlementAction} className="space-y-2 p-4">
              <input type="hidden" name="userId" value={customer.id} />
              <input type="hidden" name="redirectTo" value={`/admin/pelanggan/${customer.id}`} />
              <Label htmlFor="productId">Produk</Label>
              <Select id="productId" name="productId" required defaultValue={products[0]?.id}>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.title}</option>
                ))}
              </Select>
              <label className="flex items-center gap-2 text-[10.5px] text-muted">
                <Checkbox disabled /> Source: manual (otomatis)
              </label>
              <Button type="submit" size="sm" variant="ink" className="w-full">Berikan akses</Button>
            </form>
          </Panel>

          <Panel title="Langganan">
            <div className="divide-y divide-line">
              {customer.subscriptions.length === 0 ? (
                <p className="px-4 py-4 text-[11px] text-muted">Tidak ada langganan.</p>
              ) : (
                customer.subscriptions.map((subscription) => (
                  <div key={subscription.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold">{subscription.plan.name}</p>
                      <Badge variant={subscription.status === "active" ? "green" : "outline"}>{humanStatus(subscription.status)}</Badge>
                    </div>
                    <p className="text-[9.5px] text-muted">
                      {formatDate(subscription.currentPeriodStart)} – {formatDate(subscription.currentPeriodEnd)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
