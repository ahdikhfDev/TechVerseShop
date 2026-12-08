import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Download,
  KeyRound,
  Library,
  Lock,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DownloadButton } from "@/components/store/download-button";
import { CopyButton } from "@/components/store/copy-button";
import { requireUser } from "@/lib/auth/session";
import { getLibrary } from "@/lib/access";
import { formatDate } from "@/lib/date";
import { humanKind, humanStatus } from "@/lib/format";
import { getPlans } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Library", robots: { index: false } };

export default async function LibraryPage() {
  const user = await requireUser("/library");
  const library = await getLibrary(user.id);
  const plans = await getPlans();
  const monthly = plans.find((plan) => plan.interval === "monthly");

  const ownedIds = new Set(library.entitlements.map((entitlement) => entitlement.productId));
  const subscriptionProducts = library.includedProducts.filter((product) => !ownedIds.has(product.id));
  const activeSubscription = library.subscription;
  const hasAnything = library.entitlements.length > 0 || Boolean(activeSubscription);

  const licenseByProduct = new Map<string, typeof library.licenses>();
  for (const license of library.licenses) {
    const list = licenseByProduct.get(license.productId) ?? [];
    list.push(license);
    licenseByProduct.set(license.productId, list);
  }

  return (
    <div className="container-page py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Library</p>
          <h1 className="mt-2 text-[30px] font-bold tracking-tight md:text-[36px]">
            Hai, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Semua produk, file, dan lisensi yang bisa kamu akses.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/akun">Akun & pesanan</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/produk">Jelajahi katalog</Link>
          </Button>
        </div>
      </div>

      {!user.emailVerifiedAt ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-900">
          <span>Email kamu belum terverifikasi. Verifikasi untuk membeli All-Access.</span>
          <Link href="/verifikasi" className="font-semibold underline">Verifikasi email</Link>
        </div>
      ) : null}

      <section className="mt-6">
        {activeSubscription ? (
          <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white md:p-6">
            <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-brand/45 blur-2xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-lime">
                  <Sparkles className="size-5" />
                </span>
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/50">
                    All-Access aktif
                  </p>
                  <p className="mt-0.5 text-[16px] font-bold">{activeSubscription.plan.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-white/60">
                    Aktif sampai {formatDate(activeSubscription.currentPeriodEnd, "d MMMM yyyy")} ·{" "}
                    {activeSubscription.cancelAtPeriodEnd ? "tidak diperpanjang" : "perpanjang manual"}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button asChild size="sm" variant="white">
                  <Link href="/all-access">Perpanjang</Link>
                </Button>
                <Button asChild size="sm" className="border border-white/25 bg-transparent text-white hover:bg-white/10">
                  <Link href="/akun">Kelola</Link>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-mist/60 p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-white text-brand">
                <Sparkles className="size-5" />
              </span>
              <div>
                <p className="text-[14px] font-bold">Buka seluruh katalog dengan All-Access.</p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  Mulai {monthly ? `Rp${monthly.price.toLocaleString("id-ID")}` : "Rp99.000"}/bulan,
                  tanpa auto-charge.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/all-access">Lihat All-Access <ArrowRight /></Link>
            </Button>
          </div>
        )}
      </section>

      {!hasAnything ? (
        <section className="mt-8 rounded-2xl border border-dashed border-line bg-mist/40 px-6 py-16 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-muted">
            <Library className="size-7" />
          </span>
          <h2 className="mt-4 text-xl font-bold">Library masih kosong.</h2>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            Produk yang kamu beli akan muncul di sini, lengkap dengan file dan lisensi. Mulai dari
            katalog atau coba All-Access.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button asChild>
              <Link href="/produk">Belanja sekarang</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/all-access">All-Access</Link>
            </Button>
          </div>
        </section>
      ) : null}

      {library.entitlements.length > 0 ? (
        <section className="mt-9">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-[22px] font-bold tracking-tight">Produk kamu</h2>
              <p className="mt-0.5 text-[12px] text-muted">{library.entitlements.length} akses tercatat</p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {library.entitlements.map((entitlement) => {
              const revoked = Boolean(entitlement.revokedAt);
              const licenses = licenseByProduct.get(entitlement.productId) ?? [];
              const isCourse = entitlement.product.kind === "course";
              return (
                <article key={entitlement.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex gap-3">
                    { }
                    <img
                      src={entitlement.product.coverUrl}
                      alt=""
                      className="h-20 w-28 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                          {humanKind(entitlement.product.kind)}
                        </p>
                        <Badge variant={revoked ? "red" : entitlement.sourceType === "subscription" ? "lime" : "green"}>
                          {revoked ? "Dicabut" : entitlement.sourceType === "subscription" ? "All-Access" : "Dimiliki"}
                        </Badge>
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-snug">
                        {entitlement.product.title}
                      </h3>
                      <p className="mt-1 text-[10.5px] text-muted">
                        {entitlement.sourceType === "bundle" ? "Dari bundle" : entitlement.sourceType === "subscription" ? "Akses langganan" : "Pembelian"} ·{" "}
                        {formatDate(entitlement.grantedAt, "d MMM yyyy")}
                      </p>
                    </div>
                  </div>

                  {licenses.length > 0 ? (
                    <div className="mt-3 space-y-1.5 rounded-xl bg-mist p-3">
                      <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">
                        <KeyRound className="size-3" /> License key
                      </p>
                      {licenses.map((license) => (
                        <div key={license.id} className="flex flex-wrap items-center gap-2">
                          <code className="rounded bg-white px-2 py-1 font-mono text-[11px] font-semibold">
                            {license.key}
                          </code>
                          <CopyButton value={license.key} />
                          <span className="text-[9.5px] text-muted">
                            {humanStatus(license.status)} · {license.activationsUsed}/{license.maxActivations}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {isCourse ? (
                      <Button asChild size="sm">
                        <Link href={`/library/${entitlement.product.slug}`}>
                          <PlayCircle /> Buka course
                        </Link>
                      </Button>
                    ) : null}
                    {!revoked ? (
                      <DownloadButton
                        productId={entitlement.productId}
                        label={isCourse ? "Unduh resource" : "Unduh"}
                        variant={isCourse ? "outline" : "default"}
                        size="sm"
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10.5px] text-muted">
                        <Lock className="size-3" /> Akses berakhir
                      </span>
                    )}
                    <Link
                      href={`/produk/${entitlement.product.slug}`}
                      className="ml-auto text-[10.5px] font-semibold text-muted hover:text-ink"
                    >
                      Detail produk
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {subscriptionProducts.length > 0 ? (
        <section className="mt-9">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-[22px] font-bold tracking-tight">Termasuk All-Access</h2>
              <p className="mt-0.5 text-[12px] text-muted">
                {subscriptionProducts.length} produk bisa diakses selama langganan aktif.
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subscriptionProducts.map((product) => (
              <article key={product.id} className="flex flex-col rounded-2xl border border-line bg-white p-3.5">
                { }
                <img src={product.coverUrl} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
                <div className="mt-2.5 flex-1">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    {humanKind(product.kind)}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug">
                    {product.title}
                  </h3>
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  <DownloadButton productId={product.id} label="Unduh" size="sm" className="flex-1" />
                  {product.kind === "course" ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/library/${product.slug}`} aria-label="Buka course">
                        <BookOpen />
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {library.licenses.length > 0 ? (
        <section className="mt-9">
          <h2 className="flex items-center gap-2 text-[22px] font-bold tracking-tight">
            <KeyRound className="size-5 text-brand" /> Lisensi software
          </h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-mist/60 text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Produk</th>
                  <th className="px-4 py-2.5 font-semibold">Key</th>
                  <th className="px-4 py-2.5 font-semibold">Aktivasi</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {library.licenses.map((license) => (
                  <tr key={license.id}>
                    <td className="px-4 py-3">
                      <Link href={`/produk/${license.product.slug}`} className="font-medium hover:text-brand">
                        {license.product.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono text-[11px]">{license.key}</code>
                        <CopyButton value={license.key} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {license.activationsUsed}/{license.maxActivations}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={license.status === "active" ? "green" : "red"}>
                        {humanStatus(license.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
            <BadgeCheck className="size-3.5 text-emerald-600" />
            Verifikasi atau aktivasi perangkat lewat{" "}
            <Link href="/lisensi" className="font-semibold text-ink underline">halaman cek lisensi</Link>.
          </p>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-mist/50 px-5 py-4">
        <p className="flex items-center gap-2 text-[12px] text-muted">
          <Download className="size-4" /> Tautan unduhan kedaluwarsa? Buat baru kapan saja dari halaman ini.
        </p>
        <Link href="/bantuan" className="text-[12px] font-semibold text-brand hover:underline">
          Butuh bantuan
        </Link>
      </div>
    </div>
  );
}
