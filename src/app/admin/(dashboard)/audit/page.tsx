import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { AdminPageHeader, Panel, AdminEmpty } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/date";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin audit log", robots: { index: false } };

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const q = get("q");
  const entity = get("entity");
  const page = Math.max(1, Number(get("page") || 1));
  const limit = 40;

  const where = {
    ...(q
      ? {
          OR: [
            { action: { contains: q, mode: "insensitive" as const } },
            { entityId: { contains: q, mode: "insensitive" as const } },
            { actor: { email: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
    ...(entity ? { entityType: entity } : {}),
  };

  const [total, logs, entities] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Sistem"
        title="Audit log"
        description={`${total} catatan. Setiap aksi admin, pembayaran, dan refund tercatat.`}
      />

      <Panel>
        <form action="/admin/audit" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Aksi, entity id, atau email aktor…" className="h-9 w-full rounded-lg border border-line bg-mist/40 pl-9 pr-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white" />
          </div>
          <select name="entity" defaultValue={entity} className="h-9 rounded-lg border border-line bg-white px-2.5 text-[12px]" aria-label="Entity type">
            <option value="">Semua entity</option>
            {entities.map((item) => (
              <option key={item.entityType} value={item.entityType}>{item.entityType}</option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="ink">Filter</Button>
        </form>

        {logs.length === 0 ? (
          <AdminEmpty>Tidak ada catatan audit yang cocok.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[10.5px]">
              <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold">Waktu</th>
                  <th className="px-3 py-2 font-semibold">Aktor</th>
                  <th className="px-3 py-2 font-semibold">Aksi</th>
                  <th className="px-3 py-2 font-semibold">Entity</th>
                  <th className="px-4 py-2 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-mist/30">
                    <td className="whitespace-nowrap px-4 py-2 text-muted">{formatDateTime(log.createdAt)}</td>
                    <td className="px-3 py-2">
                      {log.actor ? (
                        <>
                          <p className="font-medium">{log.actor.name}</p>
                          <p className="text-[8.5px] text-muted">{log.actor.email}</p>
                        </>
                      ) : (
                        <span className="text-muted">system</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="outline" className="font-mono text-[9px]">{log.action}</Badge>
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {log.entityType}
                      <p className="max-w-[160px] truncate font-mono text-[8.5px]">{log.entityId}</p>
                    </td>
                    <td className="max-w-[360px] px-4 py-2">
                      <pre className="max-h-20 overflow-hidden whitespace-pre-wrap break-all font-mono text-[8.5px] text-muted">
                        {log.after ? JSON.stringify(log.after, null, 0).slice(0, 400) : "—"}
                      </pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10px] text-muted">
            <span>Halaman {page} / {totalPages}</span>
            <div className="flex gap-1.5">
              {page > 1 ? <Link href={`/admin/audit?page=${page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded border border-line px-2 py-1">Sebelumnya</Link> : null}
              {page < totalPages ? <Link href={`/admin/audit?page=${page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded border border-line px-2 py-1">Berikutnya</Link> : null}
            </div>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
