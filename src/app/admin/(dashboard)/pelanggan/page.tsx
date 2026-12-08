import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { AdminPageHeader, Panel, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/date";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin pelanggan", robots: { index: false } };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const q = get("q");

  const where = {
    role: "customer" as const,
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] }
      : {}),
  };

  const [total, customers, verifiedCount] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: {
        _count: { select: { orders: true, entitlements: true } },
        subscriptions: {
          where: { status: "active", currentPeriodEnd: { gt: new Date() } },
          include: { plan: true },
          take: 1,
          orderBy: { currentPeriodEnd: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.user.count({ where: { role: "customer", emailVerifiedAt: { not: null } } }),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="CRM"
        title="Pelanggan"
        description={`${total} pelanggan terdaftar · ${verifiedCount} email terverifikasi.`}
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <Panel>
        <form action="/admin/pelanggan" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Cari nama atau email…" className="h-9 w-full rounded-lg border border-line bg-mist/40 pl-9 pr-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white" />
          </div>
          <Button type="submit" size="sm" variant="ink">Cari</Button>
        </form>

        {customers.length === 0 ? (
          <AdminEmpty>Tidak ada pelanggan yang cocok.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[11px]">
              <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold">Pelanggan</th>
                  <th className="px-3 py-2 font-semibold">Bergabung</th>
                  <th className="px-3 py-2 font-semibold">Order</th>
                  <th className="px-3 py-2 font-semibold">Entitlement</th>
                  <th className="px-3 py-2 font-semibold">Langganan</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-mist/30">
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/pelanggan/${customer.id}`} className="font-semibold hover:text-brand">
                        {customer.name}
                      </Link>
                      <p className="text-[9.5px] text-muted">{customer.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-muted">{formatDate(customer.createdAt, "d MMM yyyy")}</td>
                    <td className="px-3 py-2.5">{customer._count.orders}</td>
                    <td className="px-3 py-2.5">{customer._count.entitlements}</td>
                    <td className="px-3 py-2.5">
                      {customer.subscriptions[0] ? (
                        <Badge variant="lime">{customer.subscriptions[0].plan.name}</Badge>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col gap-0.5">
                        <Badge variant={customer.isActive ? "green" : "red"}>{customer.isActive ? "aktif" : "nonaktif"}</Badge>
                        <span className="text-[9px] text-muted">{customer.emailVerifiedAt ? "verified" : "unverified"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={`/admin/pelanggan/${customer.id}`} className="rounded-md bg-ink px-2 py-1 text-[9.5px] font-semibold text-white hover:bg-brand">
                        Profil
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
