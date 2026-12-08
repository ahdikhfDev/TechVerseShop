import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin pesanan", robots: { index: false } };

const statuses = ["pending_payment", "fulfilled", "expired", "cancelled", "refunded", "partially_refunded"];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const q = get("q");
  const status = get("status");
  const page = Math.max(1, Number(get("page") || 1));
  const limit = 15;

  const where = {
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { name: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(status && statuses.includes(status) ? { status: status as never } : {}),
  };

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: {
        items: { select: { id: true } },
        payments: { orderBy: { attempt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Transaksi"
        title="Pesanan"
        description={`${total} pesanan. Cari berdasarkan nomor, email, atau nama.`}
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <Panel>
        <form action="/admin/pesanan" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="TV-XXXX, email, atau nama…"
              className="h-9 w-full rounded-lg border border-line bg-mist/40 pl-9 pr-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white"
            />
          </div>
          <select name="status" defaultValue={status} className="h-9 rounded-lg border border-line bg-white px-2.5 text-[12px]" aria-label="Status">
            <option value="">Semua status</option>
            {statuses.map((item) => (
              <option key={item} value={item}>{humanStatus(item)}</option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="ink">Filter</Button>
        </form>

        {orders.length === 0 ? (
          <AdminEmpty>Tidak ada pesanan yang cocok.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[11.5px]">
              <thead className="bg-mist/50 text-[9.5px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Pesanan</th>
                  <th className="px-3 py-2.5 font-semibold">Pelanggan</th>
                  <th className="px-3 py-2.5 font-semibold">Item</th>
                  <th className="px-3 py-2.5 font-semibold">Total</th>
                  <th className="px-3 py-2.5 font-semibold">Metode</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-mist/30">
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/pesanan/${order.id}`} className="font-semibold hover:text-brand">
                        {order.orderNumber}
                      </Link>
                      <p className="text-[9.5px] text-muted">{formatDate(order.createdAt, "d MMM yyyy HH.mm")}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="max-w-[180px] truncate font-medium">{order.name}</p>
                      <p className="max-w-[180px] truncate text-[9.5px] text-muted">{order.email}</p>
                    </td>
                    <td className="px-3 py-2.5">{order.items.length}</td>
                    <td className="px-3 py-2.5 font-semibold">{formatIDR(order.total)}</td>
                    <td className="px-3 py-2.5 text-muted">{order.payments[0]?.method ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={
                          order.status === "fulfilled"
                            ? "green"
                            : order.status === "pending_payment"
                              ? "amber"
                              : order.status === "refunded" || order.status === "partially_refunded"
                                ? "default"
                                : "outline"
                        }
                      >
                        <StatusDot status={order.status} /> {humanStatus(order.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={`/admin/pesanan/${order.id}`} className="rounded-md bg-ink px-2 py-1 text-[10px] font-semibold text-white hover:bg-brand">
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10.5px] text-muted">
            <span>Halaman {page} / {totalPages}</span>
            <div className="flex gap-1.5">
              {page > 1 ? <Link href={`/admin/pesanan?page=${page - 1}&status=${status}`} className="rounded-md border border-line px-2 py-1">Sebelumnya</Link> : null}
              {page < totalPages ? <Link href={`/admin/pesanan?page=${page + 1}&status=${status}`} className="rounded-md border border-line px-2 py-1">Berikutnya</Link> : null}
            </div>
          </div>
        ) : null}
      </Panel>
      <p className="mt-3 text-[10px] text-muted">
        Waktu ditampilkan dalam zona Asia/Jakarta. Data terakhir: {formatDateTime(new Date())} WIB.
      </p>
    </div>
  );
}
