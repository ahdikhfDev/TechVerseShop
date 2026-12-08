import Link from "next/link";
import type { Metadata } from "next";
import { AdminPageHeader, Panel, StatCard, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate, formatDateTime, addDays } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";
import { savePlanAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin langganan", robots: { index: false } };

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const status = get("status");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const [plans, subscriptions, activeCount, expiringCount, cancelledCount] = await Promise.all([
    prisma.subscriptionPlan.findMany({ orderBy: { price: "asc" }, include: { _count: { select: { subscriptions: true } } } }),
    prisma.subscription.findMany({
      where: status && ["active", "cancelled", "expired"].includes(status) ? { status: status as never } : {},
      include: { user: true, plan: true },
      orderBy: { currentPeriodEnd: "desc" },
      take: 100,
    }),
    prisma.subscription.count({ where: { status: "active", currentPeriodEnd: { gt: new Date() } } }),
    prisma.subscription.count({
      where: { status: "active", currentPeriodEnd: { gt: new Date(), lte: addDays(new Date(), 7) } },
    }),
    prisma.subscription.count({ where: { status: "cancelled" } }),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Retensi"
        title="Langganan"
        description="All-Access tanpa auto-charge. Perpanjangan dilakukan manual oleh pelanggan."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Aktif" value={String(activeCount)} hint="Berakhir setelah periode" tone="ink" />
        <StatCard label="Berakhir ≤7 hari" value={String(expiringCount)} hint="Pengingat otomatis" tone="brand" />
        <StatCard label="Dibatalkan" value={String(cancelledCount)} hint="Tidak diperpanjang" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.6fr]">
        <Panel title="Plan" description="Ubah harga atau nonaktifkan plan.">
          <div className="divide-y divide-line">
            {plans.map((plan) => (
              <form key={plan.id} action={savePlanAction} className="space-y-2 p-4">
                <input type="hidden" name="id" value={plan.id} />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold">{plan.name}</p>
                  <Badge variant={plan.isActive ? "green" : "outline"}>{plan.isActive ? "aktif" : "nonaktif"}</Badge>
                </div>
                <p className="text-[10px] text-muted">
                  {plan.interval} · {plan._count.subscriptions} langganan · slug {plan.slug}
                </p>
                <div className="flex gap-2">
                  <Input name="name" defaultValue={plan.name} className="h-8 flex-1 text-[11px]" aria-label="Nama plan" />
                  <Input name="price" type="number" defaultValue={plan.price} className="h-8 w-28 text-[11px]" aria-label="Harga" />
                  <label className="flex items-center gap-1 text-[10px]">
                    <input type="checkbox" name="isActive" defaultChecked={plan.isActive} className="size-3 accent-[#c60108]" /> aktif
                  </label>
                  {isAdmin ? <Button type="submit" size="sm" variant="outline" className="h-8">Simpan</Button> : null}
                </div>
              </form>
            ))}
          </div>
        </Panel>

        <Panel
          title="Daftar langganan"
          action={
            <div className="flex gap-1">
              {["", "active", "cancelled", "expired"].map((item) => (
                <Link key={item || "all"} href={item ? `/admin/langganan?status=${item}` : "/admin/langganan"} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${status === item ? "bg-ink text-white" : "border border-line"}`}>
                  {item || "semua"}
                </Link>
              ))}
            </div>
          }
        >
          {subscriptions.length === 0 ? (
            <AdminEmpty>Belum ada langganan.</AdminEmpty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[11px]">
                <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Pelanggan</th>
                    <th className="px-3 py-2 font-semibold">Plan</th>
                    <th className="px-3 py-2 font-semibold">Periode</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-4 py-2 font-semibold">Harga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {subscriptions.map((subscription) => (
                    <tr key={subscription.id} className="hover:bg-mist/30">
                      <td className="px-4 py-2.5">
                        <Link href={`/admin/pelanggan/${subscription.userId}`} className="font-medium hover:text-brand">
                          {subscription.user.name}
                        </Link>
                        <p className="text-[9px] text-muted">{subscription.user.email}</p>
                      </td>
                      <td className="px-3 py-2.5">{subscription.plan.name}</td>
                      <td className="px-3 py-2.5 text-muted">
                        {formatDate(subscription.currentPeriodStart, "d MMM")} – {formatDate(subscription.currentPeriodEnd, "d MMM yy")}
                        {subscription.cancelAtPeriodEnd ? <span className="ml-1 text-[9px] text-amber-700">tidak diperpanjang</span> : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={subscription.status === "active" ? "green" : "outline"}>
                          <StatusDot status={subscription.status} /> {humanStatus(subscription.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{formatIDR(subscription.plan.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <p className="mt-3 text-[10px] text-muted">Data terakhir: {formatDateTime(new Date())} WIB.</p>
    </div>
  );
}
