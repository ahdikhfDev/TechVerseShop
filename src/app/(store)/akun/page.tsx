import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CancelSubscriptionButton,
  PasswordForm,
  ProfileForm,
} from "@/components/store/account-forms";
import { ResendVerification } from "@/components/auth/resend-verification";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { activeSubscriptionFor } from "@/lib/subscriptions";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Akun", robots: { index: false } };

export default async function AccountPage() {
  const session = await requireUser("/akun");
  const [user, orders, subscription, entitlementCount, licenseCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id } }),
    prisma.order.findMany({
      where: { OR: [{ userId: session.id }, { email: session.email }] },
      include: { items: { select: { id: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    activeSubscriptionFor(session.id),
    prisma.entitlement.count({ where: { userId: session.id, revokedAt: null } }),
    prisma.licenseKey.count({ where: { entitlement: { userId: session.id }, status: "active" } }),
  ]);
  if (!user) return null;

  return (
    <div className="container-page py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Akun</p>
          <h1 className="mt-2 text-[30px] font-bold tracking-tight md:text-[36px]">
            {user.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted">
            {user.email}
            {user.emailVerifiedAt ? (
              <Badge variant="green">
                <BadgeCheck className="size-3" /> Terverifikasi
              </Badge>
            ) : (
              <Badge variant="amber">Belum terverifikasi</Badge>
            )}
            <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
              {user.role}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/library">
              <BookOpen /> Library
            </Link>
          </Button>
          {user.role !== "customer" ? (
            <Button asChild size="sm">
              <Link href="/admin">Admin panel <ArrowRight /></Link>
            </Button>
          ) : null}
        </div>
      </div>

      {!user.emailVerifiedAt ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-[12px] text-amber-900">
            Verifikasi email diperlukan untuk membeli All-Access dan mengamankan akun.
          </p>
          <div className="flex items-center gap-2">
            <Link href="/verifikasi" className="text-[11.5px] font-semibold underline">
              Buka halaman verifikasi
            </Link>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="flex items-center gap-2 text-[15px] font-bold">
                <ReceiptText className="size-4 text-brand" /> Pesanan
              </h2>
              <span className="text-[11px] text-muted">{orders.length} terakhir</span>
            </div>
            {orders.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-[13px] text-muted">Belum ada pesanan.</p>
                <Button asChild size="sm" className="mt-3">
                  <Link href="/produk">Mulai belanja</Link>
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[12px]">
                  <thead className="bg-mist/50 text-[10px] uppercase tracking-[0.1em] text-muted">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Pesanan</th>
                      <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                      <th className="px-3 py-2.5 font-semibold">Total</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-5 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-mist/30">
                        <td className="px-5 py-3">
                          <p className="font-semibold">{order.orderNumber}</p>
                          <p className="text-[10.5px] text-muted">{order.items.length} item</p>
                        </td>
                        <td className="px-3 py-3 text-muted">{formatDate(order.createdAt, "d MMM yyyy")}</td>
                        <td className="px-3 py-3 font-medium">{formatIDR(order.total)}</td>
                        <td className="px-3 py-3">
                          <Badge
                            variant={
                              order.status === "fulfilled"
                                ? "green"
                                : order.status === "pending_payment"
                                  ? "amber"
                                  : "outline"
                            }
                          >
                            {humanStatus(order.status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link href={`/order/${order.orderNumber}`} className="text-[11.5px] font-semibold text-brand hover:underline">
                            Detail
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[15px] font-bold">
                <Sparkles className="size-4 text-brand" /> Langganan All-Access
              </h2>
              <Link href="/all-access" className="text-[11.5px] font-semibold text-brand hover:underline">
                Lihat paket
              </Link>
            </div>
            {subscription ? (
              <div className="mt-4 rounded-xl bg-ink p-4 text-white">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                      {subscription.cancelAtPeriodEnd ? "Akan berakhir" : "Aktif"}
                    </p>
                    <p className="mt-1 text-[15px] font-bold">{subscription.plan.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/60">
                      <CalendarClock className="size-3.5" />
                      Sampai {formatDateTime(subscription.currentPeriodEnd)} WIB
                    </p>
                  </div>
                  <Badge className="bg-lime text-ink">
                    {humanStatus(subscription.status)}
                  </Badge>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button asChild size="sm" variant="white">
                    <Link href="/all-access">Perpanjang</Link>
                  </Button>
                  {!subscription.cancelAtPeriodEnd ? (
                    <CancelSubscriptionButton subscriptionId={subscription.id} />
                  ) : (
                    <span className="text-[11px] text-white/50">
                      Perpanjangan dimatikan. Akses aktif sampai periode berakhir.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mist p-4">
                <p className="text-[12px] text-muted">
                  Belum berlangganan. Buka seluruh katalog mulai Rp99.000/bulan.
                </p>
                <Button asChild size="sm">
                  <Link href="/all-access">Mulai</Link>
                </Button>
              </div>
            )}
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            {[
              { href: "/library", icon: BookOpen, label: "Produk dimiliki", value: entitlementCount },
              { href: "/library", icon: KeyRound, label: "Lisensi aktif", value: licenseCount },
              { href: "/lisensi", icon: ShieldCheck, label: "Cek lisensi", value: "Buka" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-2xl border border-line bg-white p-4 transition hover:border-brand/30"
              >
                <item.icon className="size-4 text-brand" />
                <p className="mt-3 font-display text-[22px] font-bold">{item.value}</p>
                <p className="text-[11px] text-muted">{item.label}</p>
              </Link>
            ))}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <UserRound className="size-4 text-brand" /> Profil
            </h2>
            <div className="mt-4">
              <ProfileForm name={user.name} phone={user.phone} newsletter={user.newsletterOptIn} />
            </div>
            <div className="mt-4 border-t border-line pt-4 text-[11px] text-muted">
              Email <strong className="text-ink">{user.email}</strong> tidak dapat diubah sendiri.
              Hubungi support jika perlu.
            </div>
          </section>

          {!user.emailVerifiedAt ? (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-[15px] font-bold">Verifikasi email</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                Kirim ulang tautan verifikasi ke {user.email}.
              </p>
              <div className="mt-3">
                <ResendVerification />
              </div>
            </section>
          ) : null}

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <CheckCircle2 className="size-4 text-brand" /> Keamanan
            </h2>
            <div className="mt-4">
              <PasswordForm />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-mist/50 p-5">
            <h2 className="text-[13px] font-bold">Butuh bantuan?</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Sertakan nomor pesanan agar tim support bisa membantu lebih cepat.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3 bg-white">
              <Link href="/bantuan">Hubungi support</Link>
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
