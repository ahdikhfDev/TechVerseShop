import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink, Mail, RefreshCw } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/date";
import { humanStatus } from "@/lib/format";
import { retryEmailAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin email", robots: { index: false } };

const statuses = ["queued", "sent", "failed"];

export default async function AdminEmailsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const status = get("status");
  const template = get("template");

  const [emails, statusGroups, jobs, jobGroups] = await Promise.all([
    prisma.emailLog.findMany({
      where: {
        ...(status && statuses.includes(status) ? { status: status as never } : {}),
        ...(template ? { template } : {}),
      },
      include: { order: { select: { id: true, orderNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.emailLog.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const statusCount = new Map(statusGroups.map((group) => [group.status, group._count._all]));
  const jobCount = new Map<string, number>(jobGroups.map((group) => [group.status, group._count._all]));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Operasional"
        title="Email & antrean"
        description="Di mode demo, email ditulis ke storage/outbox. Di produksi, Resend mengirim ke pelanggan."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        {[
          { label: "Terkirim", value: statusCount.get("sent") ?? 0, status: "sent" },
          { label: "Antre", value: statusCount.get("queued") ?? 0, status: "queued" },
          { label: "Gagal", value: statusCount.get("failed") ?? 0, status: "failed" },
          { label: "Job aktif", value: (jobCount.get("queued") ?? 0) + (jobCount.get("running") ?? 0), status: "active" },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-line bg-white p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{item.label}</p>
            <p className="mt-1 font-display text-[24px] font-bold">{item.value}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-muted"><StatusDot status={item.status} /> {item.status}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Panel
          title="Email log"
          action={
            <div className="flex flex-wrap gap-1">
              <Link href="/admin/email" className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${!status ? "bg-ink text-white" : "border border-line"}`}>semua</Link>
              {statuses.map((item) => (
                <Link key={item} href={`/admin/email?status=${item}`} className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${status === item ? "bg-ink text-white" : "border border-line"}`}>
                  {humanStatus(item)}
                </Link>
              ))}
            </div>
          }
        >
          {emails.length === 0 ? (
            <AdminEmpty>Belum ada email yang cocok.</AdminEmpty>
          ) : (
            <div className="divide-y divide-line">
              {emails.map((email) => (
                <div key={email.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold">{email.subject ?? email.template}</p>
                    <p className="text-[9.5px] text-muted">
                      {email.toEmail} · {email.template} · {formatDateTime(email.createdAt)}
                      {email.order ? ` · ${email.order.orderNumber}` : ""}
                    </p>
                    {email.error ? <p className="mt-0.5 text-[9px] text-red-600">{email.error}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant={email.status === "sent" ? "green" : email.status === "failed" ? "red" : "amber"}>
                      <StatusDot status={email.status} /> {humanStatus(email.status)}
                    </Badge>
                    <Link href={`/api/admin/emails/${email.id}/preview`} target="_blank" className="rounded border border-line px-1.5 py-0.5 text-[9px] font-semibold hover:text-brand">
                      <ExternalLink className="mr-1 inline size-2.5" /> Preview
                    </Link>
                    <form action={retryEmailAction}>
                      <input type="hidden" name="id" value={email.id} />
                      <input type="hidden" name="redirectTo" value="/admin/email" />
                      <button type="submit" className="rounded border border-line px-1.5 py-0.5 text-[9px] font-semibold hover:text-brand">
                        <RefreshCw className="mr-1 inline size-2.5" /> Retry
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Antrean job" description="Worker berjalan in-process saat server hidup.">
            <div className="space-y-1.5 p-4 text-[10.5px]">
              {["queued", "running", "done", "failed"].map((key) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted"><StatusDot status={key} /> {key}</span>
                  <span className="font-semibold">{jobCount.get(key) ?? 0}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-2.5 text-[9px] leading-relaxed text-muted">
              Endpoint cron: <code>POST /api/worker/tick</code> dengan header <code>Authorization: Bearer $CRON_SECRET</code>.
            </div>
          </Panel>

          <Panel title="Job terbaru">
            <div className="divide-y divide-line">
              {jobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-2 px-4 py-2 text-[9.5px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{job.type} · {job.id.slice(0, 12)}</p>
                    <p className="text-[8.5px] text-muted">
                      next {formatDateTime(job.nextRunAt)} · attempts {job.attempts}
                    </p>
                  </div>
                  <Badge variant={job.status === "done" ? "green" : job.status === "failed" ? "red" : "amber"}>
                    {job.status}
                  </Badge>
                </div>
              ))}
              {jobs.length === 0 ? <p className="px-4 py-4 text-[10.5px] text-muted">Tidak ada job.</p> : null}
            </div>
          </Panel>

          <div className="rounded-xl border border-line bg-white p-4 text-[10px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-ink"><Mail className="size-3.5" /> Mode email</p>
            <p className="mt-1">Demo: file HTML ditulis ke <code>storage/outbox/&lt;id&gt;.html</code>. Preview di panel ini membaca payload yang tersimpan.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
