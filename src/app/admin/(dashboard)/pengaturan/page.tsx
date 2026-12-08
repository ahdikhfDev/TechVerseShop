import type { Metadata } from "next";
import { BadgeCheck, CreditCard, HardDrive, Mail, Server, ShieldCheck, Sparkles } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/input";
import { PasswordForm } from "@/components/store/account-forms";
import { getSettings } from "@/lib/settings";
import { env, emailMock, midtransMock } from "@/lib/env";
import { storageMode } from "@/lib/storage";
import { prisma } from "@/lib/db";
import { updateSettingsAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin pengaturan", robots: { index: false } };

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;
  const [settings, staff] = await Promise.all([
    getSettings(),
    prisma.user.findMany({
      where: { role: { in: ["admin", "support"] } },
      select: { id: true, name: true, email: true, role: true, lastLoginAt: true },
      orderBy: { role: "asc" },
    }),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Sistem"
        title="Pengaturan"
        description="Nilai operasional toko. Kredensial provider tetap di environment variables, bukan di database."
      />
      <AdminFlash ok={ok} error={error} />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel title="Toko">
            <form action={updateSettingsAction} className="space-y-3 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="storeName">Nama toko</Label>
                  <Input id="storeName" name="storeName" defaultValue={settings.storeName} />
                </div>
                <div>
                  <Label htmlFor="supportEmail">Email support</Label>
                  <Input id="supportEmail" name="supportEmail" type="email" defaultValue={settings.supportEmail} />
                </div>
              </div>
              <div>
                <Label htmlFor="tagline">Tagline</Label>
                <Input id="tagline" name="tagline" defaultValue={settings.tagline} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <Label htmlFor="downloadLimit">Batas unduh</Label>
                  <Input id="downloadLimit" name="downloadLimit" type="number" min={1} defaultValue={settings.downloadLimit} />
                </div>
                <div>
                  <Label htmlFor="grantTtlHours">TTL grant (jam)</Label>
                  <Input id="grantTtlHours" name="grantTtlHours" type="number" min={1} defaultValue={settings.grantTtlHours} />
                </div>
                <div>
                  <Label htmlFor="orderExpiryMinutes">Order expired</Label>
                  <Input id="orderExpiryMinutes" name="orderExpiryMinutes" type="number" min={5} defaultValue={settings.orderExpiryMinutes} />
                </div>
                <div>
                  <Label htmlFor="graceDays">Grace (hari)</Label>
                  <Input id="graceDays" name="graceDays" type="number" min={0} defaultValue={settings.graceDays} />
                </div>
              </div>
              <div>
                <Label htmlFor="licenseText">Teks lisensi default</Label>
                <Textarea id="licenseText" name="licenseText" rows={4} defaultValue={settings.licenseText} />
              </div>
              <div className="flex flex-wrap gap-4 rounded-lg border border-line bg-mist/40 p-3">
                <label className="flex items-center gap-2 text-[11px]">
                  <Checkbox name="newsletterEnabled" defaultChecked={settings.newsletterEnabled} /> Newsletter aktif
                </label>
                <label className="flex items-center gap-2 text-[11px]">
                  <Checkbox name="subscriptionReminderH3" defaultChecked={settings.subscriptionReminderH3} /> Reminder H-3
                </label>
                <label className="flex items-center gap-2 text-[11px]">
                  <Checkbox name="subscriptionReminderH1" defaultChecked={settings.subscriptionReminderH1} /> Reminder H-1
                </label>
              </div>
              <Button type="submit">Simpan pengaturan</Button>
            </form>
          </Panel>

          <Panel title="Staff" description="Akses admin dan support.">
            <div className="divide-y divide-line">
              {staff.map((member) => (
                <div key={member.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[11px]">
                  <div>
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-[9.5px] text-muted">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={member.role === "admin" ? "dark" : "outline"}>{member.role}</Badge>
                    <span className="text-[9px] text-muted">
                      {member.lastLoginAt ? `login ${member.lastLoginAt.toISOString().slice(0, 10)}` : "belum login"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Keamanan akun saya">
            <div className="p-4">
              <PasswordForm />
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Provider & environment">
            <div className="divide-y divide-line text-[11px]">
              {[
                {
                  icon: CreditCard,
                  label: "Pembayaran",
                  value: midtransMock ? "Midtrans mock (demo)" : "Midtrans live",
                  ok: midtransMock,
                  hint: midtransMock ? "Simulasi pembayaran aktif" : "Signature webhook diverifikasi",
                },
                {
                  icon: HardDrive,
                  label: "Storage file",
                  value: storageMode() === "local" ? "Local private storage" : "Cloudflare R2",
                  ok: true,
                  hint: storageMode() === "local" ? "Signed route /api/storage/local" : "Presigned URL 5 menit",
                },
                {
                  icon: Mail,
                  label: "Email",
                  value: emailMock ? "Mock outbox" : "Resend",
                  ok: emailMock,
                  hint: "Template HTML transaksional",
                },
                {
                  icon: Server,
                  label: "Base URL",
                  value: env.APP_BASE_URL,
                  ok: true,
                  hint: `Worker ${env.WORKER_ENABLED ? "aktif" : "nonaktif"} · ${env.NODE_ENV}`,
                },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-3 px-4 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mist text-muted">
                    <item.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">{item.label}</p>
                    <p className="truncate font-semibold">{item.value}</p>
                    <p className="text-[9.5px] text-muted">{item.hint}</p>
                  </div>
                  <Badge variant={item.ok ? "green" : "amber"} className="shrink-0">
                    {item.ok ? "siap" : "demo"}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Checklist produksi">
            <div className="space-y-2 p-4 text-[10.5px] text-muted">
              {[
                "Set MIDTRANS_MOCK=false dan isi server key",
                "Isi kredensial R2 dan set STORAGE_DRIVER=r2",
                "Set EMAIL_DRIVER=resend dan RESEND_API_KEY",
                "Ganti SESSION_SECRET dan CRON_SECRET",
                "Jalankan prisma migrate deploy",
                "Aktifkan HTTPS agar cookie secure",
                "Daftarkan webhook Midtrans ke /api/payments/midtrans/webhook",
              ].map((item) => (
                <p key={item} className="flex items-start gap-1.5">
                  <BadgeCheck className="mt-0.5 size-3 shrink-0 text-emerald-600" /> {item}
                </p>
              ))}
            </div>
          </Panel>

          <div className="rounded-xl border border-line bg-white p-4 text-[10px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck className="size-3.5" /> Catatan keamanan</p>
            <p className="mt-1">Jangan mengubah SESSION_SECRET setelah ada sesi aktif — semua pengguna akan logout. Rotasi kredensial provider lewat environment dan redeploy.</p>
            <p className="mt-2 flex items-center gap-1.5 text-[9.5px]"><Sparkles className="size-3 text-brand" /> Semua perubahan settings dicatat di audit log.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
