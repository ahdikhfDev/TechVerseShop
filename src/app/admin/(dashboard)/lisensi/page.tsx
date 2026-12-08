import Link from "next/link";
import type { Metadata } from "next";
import { KeyRound, RotateCcw, Search, ShieldOff } from "lucide-react";
import { AdminPageHeader, Panel, StatCard, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/date";
import { humanStatus } from "@/lib/format";
import { resetLicenseActivationsAction, revokeLicenseAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin lisensi", robots: { index: false } };

export default async function AdminLicensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const q = get("q");
  const status = get("status");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const where = {
    ...(q
      ? {
          OR: [
            { key: { contains: q, mode: "insensitive" as const } },
            { product: { title: { contains: q, mode: "insensitive" as const } } },
            { entitlement: { user: { name: { contains: q, mode: "insensitive" as const } } } },
          ],
        }
      : {}),
    ...(status && ["active", "revoked", "expired"].includes(status) ? { status: status as never } : {}),
  };

  const [licenses, activeCount, revokedCount, activationAgg] = await Promise.all([
    prisma.licenseKey.findMany({
      where,
      include: {
        product: { select: { title: true, slug: true } },
        entitlement: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { activations: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.licenseKey.count({ where: { status: "active" } }),
    prisma.licenseKey.count({ where: { status: "revoked" } }),
    prisma.licenseActivation.count(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Software"
        title="Lisensi"
        description="Pantau aktivasi perangkat, reset kuota, atau cabut lisensi yang bermasalah."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Lisensi aktif" value={String(activeCount)} icon={KeyRound} tone="ink" />
        <StatCard label="Dicabut" value={String(revokedCount)} icon={ShieldOff} tone="brand" />
        <StatCard label="Total aktivasi" value={String(activationAgg)} hint="Semua perangkat" />
      </div>

      <Panel>
        <form action="/admin/lisensi" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Key, produk, atau nama pelanggan…" className="h-9 w-full rounded-lg border border-line bg-mist/40 pl-9 pr-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white" />
          </div>
          <select name="status" defaultValue={status} className="h-9 rounded-lg border border-line bg-white px-2.5 text-[12px]" aria-label="Status lisensi">
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="revoked">Dicabut</option>
            <option value="expired">Kedaluwarsa</option>
          </select>
          <Button type="submit" size="sm" variant="ink">Filter</Button>
        </form>

        {licenses.length === 0 ? (
          <AdminEmpty>Tidak ada lisensi yang cocok.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[11px]">
              <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold">Key</th>
                  <th className="px-3 py-2 font-semibold">Produk</th>
                  <th className="px-3 py-2 font-semibold">Pelanggan</th>
                  <th className="px-3 py-2 font-semibold">Aktivasi</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {licenses.map((license) => (
                  <tr key={license.id} className="hover:bg-mist/30">
                    <td className="px-4 py-2.5">
                      <code className="font-mono text-[10.5px] font-semibold">{license.key}</code>
                      <p className="text-[9px] text-muted">dibuat {formatDate(license.createdAt, "d MMM yyyy")}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Link href={`/produk/${license.product.slug}`} className="hover:text-brand">{license.product.title}</Link>
                    </td>
                    <td className="px-3 py-2.5">
                      {license.entitlement.user ? (
                        <Link href={`/admin/pelanggan/${license.entitlement.user.id}`} className="hover:text-brand">
                          {license.entitlement.user.name}
                        </Link>
                      ) : (
                        <span className="text-muted">{license.entitlement.email || "guest"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {license.activationsUsed}/{license.maxActivations}
                      <p className="text-[9px] text-muted">{license._count.activations} record</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={license.status === "active" ? "green" : "red"}>
                        <StatusDot status={license.status} /> {humanStatus(license.status)}
                      </Badge>
                      <p className="mt-0.5 text-[9px] text-muted">
                        {license.lastVerifiedAt ? formatDateTime(license.lastVerifiedAt) : "belum diverifikasi"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      {isAdmin ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <form action={resetLicenseActivationsAction}>
                            <input type="hidden" name="id" value={license.id} />
                            <input type="hidden" name="redirectTo" value="/admin/lisensi" />
                            <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[9.5px] font-semibold hover:border-ink/30">
                              <RotateCcw className="size-2.5" /> Reset
                            </button>
                          </form>
                          {license.status === "active" ? (
                            <form action={revokeLicenseAction}>
                              <input type="hidden" name="id" value={license.id} />
                              <input type="hidden" name="redirectTo" value="/admin/lisensi" />
                              <button type="submit" className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[9.5px] font-semibold text-red-700 hover:bg-red-100">
                                Cabut
                              </button>
                            </form>
                          ) : null}
                        </div>
                      ) : null}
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
