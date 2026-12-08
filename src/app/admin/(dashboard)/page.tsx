import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Banknote,
  ShoppingBag,
  Sparkles,
  Users,
  AlertTriangle,
  RotateCcw,
  Mail,
} from "lucide-react";
import { AdminPageHeader, Panel, StatCard, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { addDays, formatDate, formatDateTime, startOfJakartaDay, jakartaDateISO } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false } };

export default async function AdminDashboardPage() {
  const since = startOfJakartaDay(addDays(new Date(), -29));
  const chartSince = startOfJakartaDay(addDays(new Date(), -13));

  const [orders30, refundAgg, customers30, activeSubs, pendingRefunds, openSupport, failedJobs, recentOrders, chartOrders, topProducts, expiring] =
    await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: since }, status: { in: ["fulfilled", "partially_refunded", "refunded"] } },
        select: { total: true, status: true },
      }),
      prisma.refund.aggregate({
        where: { status: "processed", processedAt: { gte: since } },
        _sum: { amount: true },
      }),
      prisma.user.count({ where: { role: "customer", createdAt: { gte: since } } }),
      prisma.subscription.count({ where: { status: "active", currentPeriodEnd: { gt: new Date() } } }),
      prisma.refund.count({ where: { status: { in: ["requested", "approved"] } } }),
      prisma.supportMessage.count({ where: { status: "open" } }),
      prisma.job.count({ where: { status: "failed" } }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 7,
        include: { payments: { where: { status: "paid" }, take: 1 } },
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: chartSince }, status: "fulfilled" },
        select: { createdAt: true, total: true },
      }),
      prisma.product.findMany({
        orderBy: { salesCount: "desc" },
        take: 5,
        include: { category: true, prices: { where: { currency: "IDR", isActive: true }, take: 1 } },
      }),
      prisma.subscription.findMany({
        where: {
          status: "active",
          currentPeriodEnd: { gt: new Date(), lte: addDays(new Date(), 7) },
        },
        include: { user: true, plan: true },
        orderBy: { currentPeriodEnd: "asc" },
        take: 4,
      }),
    ]);

  const revenue = orders30.reduce((sum, order) => sum + order.total, 0) - (refundAgg._sum.amount ?? 0);
  const pendingOrders = await prisma.order.count({ where: { status: "pending_payment" } });

  const days = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(new Date(), index - 13);
    const key = jakartaDateISO(date);
    const total = chartOrders
      .filter((order) => jakartaDateISO(order.createdAt) === key)
      .reduce((sum, order) => sum + order.total, 0);
    return { key, label: formatDate(date, "d MMM"), total };
  });
  const maxDay = Math.max(1, ...days.map((day) => day.total));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Overview"
        title="Selamat datang di control room."
        description={`Ringkasan 30 hari terakhir. Data diambil langsung dari database — ${formatDateTime(new Date())} WIB.`}
        action={
          <Link
            href="/admin/laporan"
            className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] font-semibold hover:border-ink/30"
          >
            Laporan lengkap <ArrowUpRight className="size-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pendapatan 30 hari" value={formatIDR(revenue)} hint={`${orders30.length} pesanan terbayar`} icon={Banknote} tone="ink" href="/admin/laporan" />
        <StatCard label="Pesanan baru" value={String(orders30.length)} hint={`${pendingOrders} menunggu pembayaran`} icon={ShoppingBag} href="/admin/pesanan" />
        <StatCard label="Pelanggan baru" value={String(customers30)} hint={`${activeSubs} langganan aktif`} icon={Users} href="/admin/pelanggan" />
        <StatCard label="Perlu tindakan" value={String(pendingRefunds + openSupport + failedJobs)} hint={`${pendingRefunds} refund · ${openSupport} support · ${failedJobs} job gagal`} icon={AlertTriangle} tone="brand" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Pendapatan 14 hari" description="Pesanan berstatus fulfilled, sebelum refund.">
          <div className="px-4 pb-4 pt-5">
            <div className="flex h-40 items-end gap-1.5">
              {days.map((day) => (
                <div key={day.key} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div
                    className="rounded-t bg-brand/85 transition group-hover:bg-brand"
                    style={{ height: `${Math.max(3, (day.total / maxDay) * 100)}%` }}
                    title={`${day.label}: ${formatIDR(day.total)}`}
                  />
                  <span className="mt-1.5 hidden truncate text-center text-[8px] text-muted sm:block">
                    {day.label.split(" ")[0]}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[10.5px] text-muted">
              <span>Total 14 hari: <strong className="text-ink">{formatIDR(days.reduce((sum, day) => sum + day.total, 0))}</strong></span>
              <span>Rata-rata/hari: {formatIDR(Math.round(days.reduce((sum, day) => sum + day.total, 0) / 14))}</span>
            </div>
          </div>
        </Panel>

        <Panel
          title="Pesanan terbaru"
          action={<Link href="/admin/pesanan" className="text-[10.5px] font-semibold text-brand hover:underline">Semua</Link>}
        >
          <div className="divide-y divide-line">
            {recentOrders.map((order) => (
              <Link key={order.id} href={`/admin/pesanan/${order.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-mist/40">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-semibold">{order.orderNumber}</p>
                  <p className="truncate text-[10px] text-muted">{order.name} · {formatDate(order.createdAt, "d MMM HH.mm")}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold">{formatIDR(order.total)}</p>
                  <p className="flex items-center justify-end gap-1 text-[9.5px] text-muted">
                    <StatusDot status={order.status} /> {humanStatus(order.status)}
                  </p>
                </div>
              </Link>
            ))}
            {recentOrders.length === 0 ? <AdminEmpty>Belum ada pesanan.</AdminEmpty> : null}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Produk terlaris" action={<Link href="/admin/produk" className="text-[10.5px] font-semibold text-brand hover:underline">Kelola</Link>}>
          <div className="divide-y divide-line">
            {topProducts.map((product) => (
              <Link key={product.id} href={`/admin/produk/${product.id}`} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist/40">
                { }
                <img src={product.coverUrl} alt="" className="h-8 w-11 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold">{product.title}</p>
                  <p className="text-[9.5px] text-muted">{product.category.name}</p>
                </div>
                <p className="text-[10px] font-semibold text-muted">{product.salesCount}×</p>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel title="Refund & support" action={<Link href="/admin/refund" className="text-[10.5px] font-semibold text-brand hover:underline">Refund</Link>}>
          <div className="space-y-2 p-4">
            <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <span className="flex items-center gap-1.5"><RotateCcw className="size-3.5" /> Refund menunggu</span>
              <strong>{pendingRefunds}</strong>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-[11px] text-blue-900">
              <span className="flex items-center gap-1.5"><Mail className="size-3.5" /> Support terbuka</span>
              <strong>{openSupport}</strong>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-900">
              <span className="flex items-center gap-1.5"><AlertTriangle className="size-3.5" /> Job gagal</span>
              <strong>{failedJobs}</strong>
            </div>
            <Link href="/admin/email" className="block text-center text-[10.5px] font-semibold text-brand hover:underline">
              Buka antrean email
            </Link>
          </div>
        </Panel>

        <Panel title="Langganan segera berakhir" action={<Link href="/admin/langganan" className="text-[10.5px] font-semibold text-brand hover:underline">Semua</Link>}>
          <div className="divide-y divide-line">
            {expiring.map((subscription) => (
              <div key={subscription.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold">{subscription.user.name}</p>
                  <p className="text-[9.5px] text-muted">{subscription.plan.name}</p>
                </div>
                <Badge variant="amber">{formatDate(subscription.currentPeriodEnd, "d MMM")}</Badge>
              </div>
            ))}
            {expiring.length === 0 ? <AdminEmpty>Tidak ada yang berakhir minggu ini.</AdminEmpty> : null}
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-brand" /> Semua aksi admin tercatat di audit log.
        </span>
        <Link href="/admin/audit" className="font-semibold text-brand hover:underline">Lihat audit log</Link>
      </div>
    </div>
  );
}
