import Link from "next/link";
import type { Metadata } from "next";
import { Download, TrendingUp } from "lucide-react";
import { AdminPageHeader, Panel, StatCard } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { addDays, formatDate, formatDateTime, jakartaDateISO, startOfJakartaDay } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanKind } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin laporan", robots: { index: false } };

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const days = [7, 30, 90].includes(Number(get("days"))) ? Number(get("days")) : 30;
  const since = startOfJakartaDay(addDays(new Date(), -(days - 1)));

  const [orders, refundAgg, subscriptions, totalCustomers] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: { gte: since },
        status: { in: ["fulfilled", "partially_refunded", "refunded"] },
      },
      include: {
        items: {
          include: {
            product: { select: { title: true, kind: true, category: { select: { name: true } } } },
            plan: { select: { name: true } },
          },
        },
        payments: { where: { status: "paid" }, take: 1 },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.refund.aggregate({
      where: { status: "processed", processedAt: { gte: since } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.subscription.findMany({
      where: { status: "active", currentPeriodEnd: { gt: new Date() } },
      include: { plan: true },
    }),
    prisma.user.count({ where: { role: "customer" } }),
  ]);

  const gross = orders.reduce((sum, order) => sum + order.total, 0);
  const refunded = refundAgg._sum.amount ?? 0;
  const net = gross - refunded;
  const aov = orders.length ? Math.round(gross / orders.length) : 0;
  const units = orders.reduce((sum, order) => sum + order.items.length, 0);

  const daily = Array.from({ length: days }, (_, index) => {
    const date = addDays(new Date(), index - (days - 1));
    const key = jakartaDateISO(date);
    const bucket = orders.filter((order) => jakartaDateISO(order.createdAt) === key);
    return {
      key,
      label: formatDate(date, days <= 30 ? "d MMM" : "d/M"),
      total: bucket.reduce((sum, order) => sum + order.total, 0),
      count: bucket.length,
    };
  });
  const maxDay = Math.max(1, ...daily.map((day) => day.total));

  const productMap = new Map<string, { title: string; kind: string; revenue: number; units: number }>();
  for (const order of orders) {
    for (const item of order.items) {
      if (!item.product) continue;
      const key = item.product.title;
      const entry = productMap.get(key) ?? {
        title: item.product.title,
        kind: item.product.kind,
        revenue: 0,
        units: 0,
      };
      entry.revenue += item.price - item.discount;
      entry.units += 1;
      productMap.set(key, entry);
    }
  }
  const topProducts = [...productMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  const categoryMap = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      if (!item.product) continue;
      const name = item.product.category.name;
      categoryMap.set(name, (categoryMap.get(name) ?? 0) + (item.price - item.discount));
    }
  }
  const categories = [...categoryMap.entries()].sort((a, b) => b[1] - a[1]);

  const methods = new Map<string, { count: number; amount: number }>();
  for (const order of orders) {
    const method = order.payments[0]?.method ?? "lainnya";
    const entry = methods.get(method) ?? { count: 0, amount: 0 };
    entry.count += 1;
    entry.amount += order.total;
    methods.set(method, entry);
  }

  const mrr = subscriptions.reduce(
    (sum, subscription) =>
      sum + (subscription.plan.interval === "yearly" ? Math.round(subscription.plan.price / 12) : subscription.plan.price),
    0,
  );

  return (
    <div>
      <AdminPageHeader
        eyebrow="Analitik"
        title="Laporan"
        description={`Periode ${formatDate(since, "d MMM yyyy")} – ${formatDate(new Date(), "d MMM yyyy")} · ${orders.length} pesanan lunas.`}
        action={
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-lg border border-line bg-white p-0.5">
              {[7, 30, 90].map((value) => (
                <Link
                  key={value}
                  href={`/admin/laporan?days=${value}`}
                  className={`rounded-md px-2.5 py-1.5 text-[10.5px] font-semibold ${days === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                >
                  {value}h
                </Link>
              ))}
            </div>
            <a
              href={`/api/admin/reports/export?days=${days}`}
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-[11px] font-semibold text-white hover:bg-brand"
            >
              <Download className="size-3.5" /> CSV
            </a>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Penjualan bruto" value={formatIDR(gross)} hint={`${orders.length} pesanan`} icon={TrendingUp} tone="ink" />
        <StatCard label="Refund" value={formatIDR(refunded)} hint={`${refundAgg._count._all} refund diproses`} tone="brand" />
        <StatCard label="Net revenue" value={formatIDR(net)} hint={`AOV ${formatIDR(aov)}`} />
        <StatCard label="Unit terjual" value={String(units)} hint={`${totalCustomers} pelanggan total`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Penjualan harian" description="Total order lunas per hari (WIB), sebelum refund.">
          <div className="p-4">
            <div className="flex h-44 items-end gap-[3px]">
              {daily.map((day) => (
                <div key={day.key} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div
                    className="rounded-t bg-brand/80 transition hover:bg-brand"
                    style={{ height: `${Math.max(2, (day.total / maxDay) * 100)}%` }}
                    title={`${day.label}: ${formatIDR(day.total)} (${day.count} order)`}
                  />
                  {days <= 30 ? (
                    <span className="mt-1 hidden text-center text-[7.5px] text-muted sm:block">{day.label.split(" ")[0]}</span>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[9px] text-muted">
              <span>{daily[0]?.label}</span>
              <span>{daily[daily.length - 1]?.label}</span>
            </div>
          </div>
        </Panel>

        <Panel title="Metode pembayaran">
          <div className="divide-y divide-line">
            {[...methods.entries()].map(([method, data]) => (
              <div key={method} className="flex items-center justify-between px-4 py-2.5 text-[11px]">
                <span className="font-medium capitalize">{method}</span>
                <span className="text-muted">{data.count}× · {formatIDR(data.amount)}</span>
              </div>
            ))}
            {methods.size === 0 ? <p className="px-4 py-6 text-[11px] text-muted">Belum ada pembayaran.</p> : null}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Produk teratas" description="Berdasarkan revenue item (setelah diskon).">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-[11px]">
              <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold">Produk</th>
                  <th className="px-3 py-2 font-semibold">Tipe</th>
                  <th className="px-3 py-2 text-right font-semibold">Unit</th>
                  <th className="px-4 py-2 text-right font-semibold">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {topProducts.map((product) => (
                  <tr key={product.title}>
                    <td className="max-w-[280px] truncate px-4 py-2.5 font-medium">{product.title}</td>
                    <td className="px-3 py-2.5 text-muted">{humanKind(product.kind)}</td>
                    <td className="px-3 py-2.5 text-right">{product.units}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatIDR(product.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Per kategori">
            <div className="divide-y divide-line">
              {categories.map(([name, revenue]) => (
                <div key={name} className="px-4 py-2.5">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-medium">{name}</span>
                    <span className="font-semibold">{formatIDR(revenue)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${gross ? (revenue / gross) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Langganan">
            <div className="space-y-2 p-4 text-[11px]">
              <div className="flex justify-between">
                <span className="text-muted">Langganan aktif</span>
                <span className="font-semibold">{subscriptions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Estimasi MRR</span>
                <span className="font-semibold">{formatIDR(mrr)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Estimasi ARR</span>
                <span className="font-semibold">{formatIDR(mrr * 12)}</span>
              </div>
              <Badge variant="outline">Tanpa auto-charge · perpanjangan manual</Badge>
            </div>
          </Panel>
        </div>
      </div>

      <p className="mt-3 text-[10px] text-muted">Dihitung {formatDateTime(new Date())} WIB. Refund dikurangkan dari bruto, bukan per hari.</p>
    </div>
  );
}
