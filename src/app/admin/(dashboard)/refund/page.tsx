import Link from "next/link";
import type { Metadata } from "next";
import { Check, RotateCcw, X } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDateTime, addDays, startOfJakartaDay } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";
import {
  approveRefundAction,
  processRefundAction,
  rejectRefundAction,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin refund", robots: { index: false } };

const statuses = ["requested", "approved", "processed", "rejected"];

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const status = get("status");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const [refunds, requestedCount, approvedCount, processedAgg] = await Promise.all([
    prisma.refund.findMany({
      where: status && statuses.includes(status) ? { status: status as never } : {},
      include: {
        order: { select: { id: true, orderNumber: true, email: true, total: true } },
        payment: { select: { amount: true, method: true, status: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
    }),
    prisma.refund.count({ where: { status: "requested" } }),
    prisma.refund.count({ where: { status: "approved" } }),
    prisma.refund.aggregate({
      where: { status: "processed", processedAt: { gte: startOfJakartaDay(addDays(new Date(), -29)) } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Transaksi"
        title="Refund"
        description="Tinjau permintaan, setujui, lalu proses. Proses refund penuh mencabut akses produk."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Menunggu review" value={String(requestedCount)} hint="Status requested" tone="brand" />
        <StatCard label="Disetujui" value={String(approvedCount)} hint="Siap diproses" />
        <StatCard label="Refund 30 hari" value={formatIDR(processedAgg._sum.amount ?? 0)} hint={`${processedAgg._count._all} refund diproses`} />
      </div>

      <Panel
        title="Daftar refund"
        action={
          <div className="flex flex-wrap gap-1">
            <Link href="/admin/refund" className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${!status ? "bg-ink text-white" : "border border-line hover:bg-mist"}`}>Semua</Link>
            {statuses.map((item) => (
              <Link key={item} href={`/admin/refund?status=${item}`} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${status === item ? "bg-ink text-white" : "border border-line hover:bg-mist"}`}>
                {humanStatus(item)}
              </Link>
            ))}
          </div>
        }
      >
        {refunds.length === 0 ? (
          <AdminEmpty>Tidak ada refund.</AdminEmpty>
        ) : (
          <div className="divide-y divide-line">
            {refunds.map((refund) => (
              <div key={refund.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/pesanan/${refund.order.id}`} className="text-[12px] font-bold hover:text-brand">
                        {refund.order.orderNumber}
                      </Link>
                      <Badge variant={refund.status === "processed" ? "green" : refund.status === "rejected" ? "red" : "amber"}>
                        <StatusDot status={refund.status} /> {humanStatus(refund.status)}
                      </Badge>
                      {refund.amount >= refund.payment.amount ? <Badge variant="dark">penuh</Badge> : <Badge variant="outline">sebagian</Badge>}
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {refund.order.email} · diminta {formatDateTime(refund.createdAt)} · oleh {refund.requestedBy}
                    </p>
                    <p className="mt-1 text-[11.5px] font-semibold">{formatIDR(refund.amount)} — {refund.reason}</p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      Pembayaran {formatIDR(refund.payment.amount)} · {refund.payment.method ?? "—"} · {refund.payment.status}
                    </p>
                    {refund.notes ? <p className="mt-1 text-[10px] italic text-muted">Catatan: {refund.notes}</p> : null}
                  </div>

                  {isAdmin && (refund.status === "requested" || refund.status === "approved") ? (
                    <div className="flex flex-col gap-2 sm:w-[320px]">
                      <form action={processRefundAction} className="flex gap-1.5">
                        <input type="hidden" name="id" value={refund.id} />
                        <Input name="notes" placeholder="Catatan proses (opsional)" className="h-8 text-[11px]" />
                        <Button type="submit" size="sm" className="shrink-0">
                          <Check /> Proses
                        </Button>
                      </form>
                      {refund.status === "requested" ? (
                        <div className="flex gap-1.5">
                          <form action={approveRefundAction} className="flex-1">
                            <input type="hidden" name="id" value={refund.id} />
                            <Button type="submit" size="sm" variant="outline" className="w-full">
                              Setujui
                            </Button>
                          </form>
                          <form action={rejectRefundAction} className="flex-1">
                            <input type="hidden" name="id" value={refund.id} />
                            <input type="hidden" name="notes" value="Ditolak setelah review" />
                            <Button type="submit" size="sm" variant="outline" className="w-full border-red-200 text-red-700">
                              <X /> Tolak
                            </Button>
                          </form>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted">
        <RotateCcw className="size-3" /> Refund penuh otomatis mencabut entitlement, grant, dan license key terkait.
      </p>
    </div>
  );
}
