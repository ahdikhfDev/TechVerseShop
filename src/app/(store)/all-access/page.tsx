import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, Check, Sparkles, Zap } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { SubscribeButton } from "@/components/store/subscribe-button";
import { Badge } from "@/components/ui/badge";
import { getPlans, getTrendingProducts } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { activeSubscriptionFor } from "@/lib/subscriptions";
import { formatDate } from "@/lib/date";
import { formatIDR } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "All-Access",
  description:
    "Satu langganan untuk seluruh katalog All-Access TechVerse. Tanpa auto-charge, batalkan kapan saja.",
};

const comparison = [
  { feature: "Produk pilihan", single: "Permanen", all: "Selama langganan" },
  { feature: "Unduhan file", single: "Ya", all: "Ya, batas wajar" },
  { feature: "Lisensi software", single: "Ya", all: "Ya" },
  { feature: "Update versi", single: "Ya", all: "Ya" },
  { feature: "Invoice", single: "Ya", all: "Ya" },
  { feature: "Auto-charge", single: "Tidak", all: "Tidak" },
];

const faqs = [
  {
    q: "Apakah All-Access memperpanjang otomatis?",
    a: "Tidak. Kami tidak menyimpan mandat pembayaran. Saat periode hampir habis, kami mengirim pengingat dan kamu bisa memperpanjang manual.",
  },
  {
    q: "Apa yang terjadi pada produk yang sudah diunduh?",
    a: "File yang sudah kamu unduh tetap bisa dipakai. Lisensi yang diterbitkan saat langganan aktif tetap berlaku sesuai ketentuan produk. Akses unduhan baru berhenti ketika langganan berakhir.",
  },
  {
    q: "Apakah semua produk termasuk?",
    a: "Produk berlabel All-Access di halaman produk. Beberapa produk software dijual terpisah karena lisensi dan dukungannya berbeda.",
  },
  {
    q: "Bisa berhenti kapan saja?",
    a: "Bisa. Matikan perpanjangan di halaman akun. Akses tetap aktif sampai akhir periode yang sudah dibayar.",
  },
];

export default async function AllAccessPage() {
  const [plans, products, user] = await Promise.all([
    getPlans(),
    getTrendingProducts(4),
    getCurrentUser(),
  ]);
  const subscription = user ? await activeSubscriptionFor(user.id) : null;
  const yearly = plans.find((plan) => plan.interval === "yearly");
  const monthly = plans.find((plan) => plan.interval === "monthly");

  return (
    <div>
      <section className="container-page pt-8">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-ink px-6 py-10 text-white md:px-10 md:py-14">
          <div className="pointer-events-none absolute -right-20 -top-24 size-96 rounded-full bg-brand/50 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <Badge className="bg-lime text-ink">
                <Sparkles className="size-3" /> All-Access
              </Badge>
              <h1 className="balance mt-4 max-w-[17ch] font-display text-[36px] font-bold leading-[1.03] tracking-[-0.04em] md:text-[52px]">
                Semua produk, satu langganan.
              </h1>
              <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-white/65">
                Untuk yang sering eksplorasi: buka seluruh katalog All-Access, unduh sesuai batas
                wajar, dan berhenti kapan saja. Tanpa auto-charge, tanpa jebakan.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4 text-[12px] text-white/60">
                <span className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-lime" /> Batalkan kapan saja
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-lime" /> Invoice tersimpan
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-lime" /> Prioritas support
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="grid grid-cols-2 gap-3">
                {products.slice(0, 2).map((product, index) => (
                  <Link
                    key={product.id}
                    href={`/produk/${product.slug}`}
                    className={`overflow-hidden rounded-2xl border-[5px] border-white/15 bg-white transition hover:-translate-y-0.5 ${
                      index === 1 ? "translate-y-4" : ""
                    }`}
                  >
                    { }
                    <img src={product.coverUrl} alt={product.title} className="aspect-[4/3] w-full object-cover" />
                    <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-ink">
                      <span className="truncate text-[10px] font-semibold">{product.title}</span>
                      <span className="text-[10px] font-bold text-brand">Included</span>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 backdrop-blur">
                <Zap className="size-4 text-lime" />
                <p className="text-[11.5px] text-white/75">
                  Akses aktif <strong className="text-white">&lt; 1 menit</strong> setelah bayar
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {subscription ? (
        <section className="container-page mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] text-emerald-900">
            <span className="flex items-center gap-2">
              <BadgeCheck className="size-4" />
              Langganan <strong>{subscription.plan.name}</strong> aktif sampai{" "}
              {formatDate(subscription.currentPeriodEnd, "d MMMM yyyy")}.
            </span>
            <Link href="/akun" className="font-semibold underline">Kelola langganan</Link>
          </div>
        </section>
      ) : null}

      <section className="container-page mt-10">
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => {
            const featured = plan.interval === "yearly";
            const benefits = Array.isArray(plan.benefits) ? (plan.benefits as string[]) : [];
            return (
              <div
                key={plan.id}
                className={`relative overflow-hidden rounded-[1.4rem] border p-6 ${
                  featured ? "border-ink bg-ink text-white" : "border-line bg-white"
                }`}
              >
                {featured ? (
                  <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-brand/40 blur-2xl" />
                ) : null}
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${featured ? "text-lime" : "text-brand"}`}>
                      {plan.interval === "yearly" ? "Paling hemat" : "Fleksibel"}
                    </p>
                    {featured ? <Badge className="bg-lime text-ink">Hemat 24%</Badge> : null}
                  </div>
                  <h2 className="mt-3 text-xl font-bold">{plan.name}</h2>
                  <div className="mt-2 flex items-end gap-1.5">
                    <p className="font-display text-[36px] font-bold leading-none">{formatIDR(plan.price)}</p>
                    <p className={`pb-1 text-[12px] ${featured ? "text-white/50" : "text-muted"}`}>
                      /{plan.interval === "yearly" ? "tahun" : "bulan"}
                    </p>
                  </div>
                  {featured ? (
                    <p className="mt-1 text-[11px] text-white/50">
                      Setara {formatIDR(Math.round(plan.price / 12))}/bulan
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-muted">Tanpa komitmen jangka panjang.</p>
                  )}

                  <ul className="mt-5 space-y-2">
                    {benefits.map((benefit) => (
                      <li key={benefit} className={`flex items-start gap-2 text-[12.5px] ${featured ? "text-white/75" : "text-ink/75"}`}>
                        <Check className={`mt-0.5 size-4 shrink-0 ${featured ? "text-lime" : "text-emerald-600"}`} />
                        {benefit}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    <SubscribeButton
                      planId={plan.id}
                      authenticated={Boolean(user)}
                      verified={Boolean(user?.emailVerifiedAt)}
                      label={`Pilih ${plan.interval === "yearly" ? "tahunan" : "bulanan"}`}
                      variant={featured ? "white" : "default"}
                      className="w-full"
                    />
                  </div>
                  <p className={`mt-2 text-center text-[10px] ${featured ? "text-white/40" : "text-muted"}`}>
                    Pembayaran via Midtrans · tanpa auto-charge
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[11px] text-muted">
          Harga sudah termasuk pajak yang berlaku. Butuh invoice perusahaan?{" "}
          <Link href="/bantuan" className="font-semibold text-ink underline">Hubungi support</Link>.
        </p>
      </section>

      <section className="container-page mt-14">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[18px] font-bold">Beli satuan vs All-Access</h2>
          </div>
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-mist/60 text-[10px] uppercase tracking-[0.12em] text-muted">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Fitur</th>
                <th className="px-5 py-2.5 font-semibold">Beli satuan</th>
                <th className="px-5 py-2.5 font-semibold">All-Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.map((row) => (
                <tr key={row.feature}>
                  <td className="px-5 py-3 font-medium">{row.feature}</td>
                  <td className="px-5 py-3 text-muted">{row.single}</td>
                  <td className="px-5 py-3 font-semibold text-brand">{row.all}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Contoh isi katalog</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">Yang bisa kamu akses</h2>
          </div>
          <Link href="/produk" className="text-[12.5px] font-semibold text-muted hover:text-ink">
            Lihat semua
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="container-page mt-14 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Pertanyaan umum</h2>
          <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
            {faqs.map((faq) => (
              <details key={faq.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-mist p-6">
          <h2 className="text-xl font-bold">Masih ragu?</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Mulai dari paket bulanan. Kalau tidak cocok, matikan perpanjangan — akses tetap jalan
            sampai akhir periode. Tidak ada penalti.
          </p>
          <div className="mt-5 space-y-2">
            {[
              "Tidak ada auto-charge",
              "Pengingat 3 hari sebelum berakhir",
              "Bisa pindah ke tahunan kapan saja",
            ].map((item) => (
              <p key={item} className="flex items-center gap-2 text-[12.5px]">
                <Check className="size-4 text-emerald-600" /> {item}
              </p>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {monthly ? (
              <SubscribeButton
                planId={monthly.id}
                authenticated={Boolean(user)}
                verified={Boolean(user?.emailVerifiedAt)}
                label="Mulai bulanan"
                size="sm"
              />
            ) : null}
            {yearly ? (
              <SubscribeButton
                planId={yearly.id}
                authenticated={Boolean(user)}
                verified={Boolean(user?.emailVerifiedAt)}
                label="Mulai tahunan"
                variant="outline"
                size="sm"
              />
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
