import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CreditCard,
  Download,
  FileLock2,
  Headphones,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { CategoryIcon } from "@/components/store/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getCategories,
  getCollections,
  getFeaturedProducts,
  getNewProducts,
  getPlans,
  getStorefrontStats,
  getTrendingProducts,
} from "@/lib/catalog";
import { formatIDR } from "@/lib/money";
import { humanKind } from "@/lib/format";

export const dynamic = "force-dynamic";

const trust = [
  {
    icon: CreditCard,
    title: "Pembayaran aman",
    text: "QRIS, e-wallet, dan virtual account lewat Midtrans.",
  },
  {
    icon: Zap,
    title: "Akses instan",
    text: "File dan lisensi aktif otomatis setelah pembayaran.",
  },
  {
    icon: FileLock2,
    title: "File privat",
    text: "Unduhan memakai tautan bertanda tangan yang kedaluwarsa.",
  },
  {
    icon: Headphones,
    title: "Support manusia",
    text: "Tim kami menjawab pertanyaan produk dan lisensi.",
  },
];

const faqs = [
  {
    q: "Apakah produknya bisa langsung dipakai?",
    a: "Ya. Setelah pembayaran terkonfirmasi, akses produk, tautan unduhan, dan lisensi (jika ada) aktif otomatis di halaman pesanan dan library kamu.",
  },
  {
    q: "Apa bedanya All-Access dengan beli satuan?",
    a: "All-Access adalah langganan bulanan atau tahunan yang membuka semua produk berlabel All-Access selama langganan aktif. Membeli satuan memberi akses permanen untuk produk tersebut.",
  },
  {
    q: "Bagaimana cara memakai lisensi software?",
    a: "Buka halaman Cek Lisensi, masukkan slug produk, license key, dan ID perangkat. Sistem akan mencatat aktivasi dan memvalidasi batas perangkat.",
  },
  {
    q: "Apakah bisa refund?",
    a: "Produk digital yang sudah diunduh umumnya tidak dapat direfund. Jika file bermasalah atau tidak sesuai deskripsi, hubungi support dengan nomor pesanan.",
  },
];

export default async function HomePage() {
  const [categories, trending, featured, fresh, collections, plans, stats] = await Promise.all([
    getCategories(),
    getTrendingProducts(8),
    getFeaturedProducts(6),
    getNewProducts(4),
    getCollections(),
    getPlans(),
    getStorefrontStats(),
  ]);

  const monthlyPlan = plans.find((plan) => plan.interval === "monthly") ?? plans[0];
  const heroCovers = (featured.length > 0 ? featured : trending).slice(0, 3);

  return (
    <div>
      <section className="container-page pt-5 md:pt-7">
        <div className="grid gap-4 lg:grid-cols-[1.48fr_1fr]">
          <div className="relative overflow-hidden rounded-[1.6rem] bg-brand px-6 py-9 text-white md:px-10 md:py-12 lg:min-h-[460px]">
            <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full border-[40px] border-white/10" />
            <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full border-[1.5px] border-dashed border-white/20" />
            <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:44px_44px]" />

            <div className="relative flex flex-col">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold backdrop-blur">
                <Sparkles className="size-3.5 text-lime" />
                Kurasi mingguan · edisi Desember
              </span>

              <h1 className="balance mt-6 max-w-[15ch] font-display text-[38px] font-bold leading-[1.02] tracking-[-0.045em] md:text-[54px] lg:text-[58px]">
                Aset digital yang bikin karyamu naik level.
              </h1>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/75 md:text-[15px]">
                Template, course, software, dan bundle pilihan. Sekali beli, langsung dipakai —
                tanpa langganan yang bikin bingung.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Button asChild variant="white" size="lg" className="font-bold">
                  <Link href="/produk">
                    Jelajahi katalog <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="border border-white/30 bg-transparent text-white hover:bg-white/10"
                >
                  <Link href="/all-access">
                    <Sparkles /> Lihat All-Access
                  </Link>
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] text-white/70">
                <span className="flex items-center gap-2">
                  <span className="flex -space-x-2">
                    {["A", "R", "D", "+"].map((letter, index) => (
                      <span
                        key={letter}
                        className="grid size-7 place-items-center rounded-full border-2 border-brand bg-white text-[10px] font-bold text-ink"
                        style={{ opacity: 1 - index * 0.12 }}
                      >
                        {letter}
                      </span>
                    ))}
                  </span>
                  {stats.customers.toLocaleString("id-ID")}+ kreator bergabung
                </span>
                <span className="flex items-center gap-1.5">
                  <Star className="size-3.5 fill-lime text-lime" />
                  {stats.products} produk terkurasi
                </span>
                <span className="hidden items-center gap-1.5 sm:flex">
                  <BadgeCheck className="size-3.5 text-lime" /> Akses instan
                </span>
              </div>
            </div>

            <div className="relative mt-9 hidden h-[300px] lg:block">
              {heroCovers.map((product, index) => {
                const positions = [
                  "left-0 top-2 w-[54%] -rotate-[4deg] z-20",
                  "right-2 top-0 w-[46%] rotate-[5deg] z-10",
                  "right-16 bottom-0 w-[42%] -rotate-[2deg] z-30",
                ];
                return (
                  <Link
                    key={product.id}
                    href={`/produk/${product.slug}`}
                    className={`absolute overflow-hidden rounded-2xl border-[5px] border-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] transition hover:z-40 hover:scale-[1.02] ${positions[index]}`}
                  >
                    { }
                    <img
                      src={product.coverUrl}
                      alt={product.title}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 text-ink">
                      <span className="truncate text-[11px] font-semibold">{product.title}</span>
                      <span className="shrink-0 text-[11px] font-bold text-brand">
                        {formatIDR(product.prices[0]?.amount ?? 0)}
                      </span>
                    </div>
                  </Link>
                );
              })}
              <div className="absolute bottom-6 left-1/3 z-40 flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-ink shadow-xl">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
                  <Download className="size-4" />
                </span>
                <span>
                  <span className="block text-[10px] font-medium text-muted">Rata-rata akses</span>
                  <span className="block text-[12px] font-bold">&lt; 1 menit</span>
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="relative overflow-hidden rounded-[1.4rem] bg-ink p-6 text-white">
              <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-brand/30 blur-2xl" />
              <div className="flex items-center justify-between">
                <Badge className="bg-white/10 text-white">
                  <Sparkles className="size-3" /> All-Access
                </Badge>
                <ArrowUpRight className="size-5 text-white/40" />
              </div>
              <h2 className="mt-5 max-w-[14ch] font-display text-[26px] font-bold leading-[1.05] tracking-tight">
                Satu langganan, semua produk.
              </h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">
                Buka seluruh katalog All-Access selama langganan aktif. Batalkan kapan saja.
              </p>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45">Mulai dari</p>
                  <p className="font-display text-[24px] font-bold leading-tight">
                    {formatIDR(monthlyPlan?.price ?? 99000)}
                    <span className="text-[11px] font-medium text-white/50">/bln</span>
                  </p>
                </div>
                <Button asChild size="sm" variant="white">
                  <Link href="/all-access">Mulai</Link>
                </Button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[1.4rem] bg-lime p-6 text-ink">
              <div className="pointer-events-none absolute -bottom-12 -right-12 size-40 rounded-full border-[22px] border-ink/10" />
              <Badge variant="dark">Hemat 40%</Badge>
              <h2 className="mt-4 max-w-[15ch] font-display text-[24px] font-bold leading-[1.06] tracking-tight">
                Bundle starter untuk builder.
              </h2>
              <p className="mt-2 max-w-[28ch] text-[12.5px] leading-relaxed text-ink/65">
                UI kit, notion template, dan icon pack dalam satu paket.
              </p>
              <Link
                href="/produk?kind=bundle"
                className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-bold underline-offset-4 hover:underline"
              >
                Lihat bundle <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="hidden items-center justify-between gap-4 rounded-[1.4rem] border border-line bg-mist/60 px-6 py-5 sm:col-span-2 lg:col-span-1 lg:flex">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">
                  Baru minggu ini
                </p>
                <p className="mt-1 font-display text-[17px] font-bold">
                  {fresh[0]?.title ?? "Koleksi baru segera hadir"}
                </p>
                <p className="mt-1 text-[11.5px] text-muted">
                  {fresh[0] ? humanKind(fresh[0].kind) : "Pantau terus"} ·{" "}
                  {fresh[0] ? formatIDR(fresh[0].prices[0]?.amount ?? 0) : ""}
                </p>
              </div>
              <Button asChild variant="outline" size="icon" className="shrink-0 bg-white">
                <Link href={fresh[0] ? `/produk/${fresh[0].slug}` : "/produk"} aria-label="Lihat produk baru">
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-4">
        <div className="grid overflow-hidden rounded-2xl border border-line bg-white sm:grid-cols-2 lg:grid-cols-4">
          {[
            { value: `${stats.products}+`, label: "Produk terkurasi" },
            { value: `${stats.orders.toLocaleString("id-ID")}+`, label: "Pesanan diproses" },
            { value: `${stats.categories}`, label: "Kategori" },
            { value: "< 1 mnt", label: "Rata-rata akses" },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`px-6 py-5 ${index > 0 ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}
            >
              <p className="font-display text-[24px] font-bold tracking-tight">{item.value}</p>
              <p className="mt-0.5 text-[12px] text-muted">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              Mulai dari sini
            </p>
            <h2 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">
              Belanja sesuai kebutuhan
            </h2>
            <p className="mt-1.5 max-w-lg text-[13.5px] leading-relaxed text-muted">
              Dari template siap pakai sampai course yang menuntun langkah per langkah.
            </p>
          </div>
          <Link
            href="/produk"
            className="flex items-center gap-1 text-[13px] font-semibold text-ink hover:text-brand"
          >
            Semua produk <ArrowUpRight className="size-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/kategori/${category.slug}`}
              className="group rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[0_16px_30px_-24px_rgba(198,1,8,0.5)]"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-mist text-ink transition group-hover:bg-brand group-hover:text-white">
                <CategoryIcon icon={category.icon} className="size-5" />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold leading-tight">{category.name}</p>
              <p className="mt-0.5 text-[11px] text-muted">{category._count.products} produk</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              Paling dicari
            </p>
            <h2 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">
              Sedang ramai di TechVerse
            </h2>
          </div>
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-white p-1">
            {[
              { label: "Semua", href: "/produk" },
              { label: "Template", href: "/produk?kind=template" },
              { label: "Course", href: "/produk?kind=course" },
              { label: "Software", href: "/produk?kind=software" },
            ].map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-muted transition hover:bg-mist hover:text-ink"
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {trending.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-ink px-6 py-9 text-white md:px-10 md:py-11">
          <div className="pointer-events-none absolute inset-0 stripe-bg opacity-[0.35]" />
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-brand/40 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <Badge className="bg-lime text-ink">All-Access</Badge>
              <h2 className="balance mt-4 max-w-[18ch] font-display text-[30px] font-bold leading-[1.05] tracking-tight md:text-[38px]">
                Semua produk, satu langganan.
              </h2>
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-white/60">
                Ideal untuk yang sering eksplorasi. Buka seluruh katalog All-Access, unduh sesuai
                batas wajar, dan batalkan kapan saja — tanpa auto-charge.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button asChild variant="white" size="lg">
                  <Link href="/all-access">
                    Mulai All-Access <ArrowRight />
                  </Link>
                </Button>
                <span className="text-[12px] text-white/50">
                  {monthlyPlan ? `${formatIDR(monthlyPlan.price)} / bulan` : "Mulai Rp99.000 / bulan"}
                </span>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Akses ke semua produk berlabel All-Access",
                "Lisensi tetap berlaku setelah langganan berakhir",
                "Unduhan langsung dari library",
                "Tanpa auto-charge, perpanjang manual",
                "Invoice dan riwayat tersimpan",
                "Prioritas support",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-white/75">
                  <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-lime text-ink">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="grid gap-6 rounded-2xl border border-line bg-white px-5 py-7 sm:grid-cols-2 lg:grid-cols-4 lg:px-7">
          {trust.map((item) => (
            <div key={item.title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mist text-brand">
                <item.icon className="size-5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold">{item.title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {fresh.length > 0 ? (
        <section className="container-page mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                Baru rilis
              </p>
              <h2 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">
                Baru masuk katalog
              </h2>
            </div>
            <Link
              href="/produk?sort=terbaru"
              className="flex items-center gap-1 text-[13px] font-semibold hover:text-brand"
            >
              Lihat semua <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {fresh.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      {collections.length > 0 ? (
        <section className="container-page mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                Koleksi kurasi
              </p>
              <h2 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">
                Paket sesuai momen
              </h2>
            </div>
            <Link
              href="/koleksi"
              className="flex items-center gap-1 text-[13px] font-semibold hover:text-brand"
            >
              Semua koleksi <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {collections.slice(0, 3).map((collection, index) => (
              <Link
                key={collection.id}
                href={`/koleksi/${collection.slug}`}
                className={`group relative min-h-[220px] overflow-hidden rounded-[1.25rem] border border-line bg-ink text-white ${
                  index === 0 ? "lg:row-span-2 lg:min-h-[464px]" : ""
                }`}
              >
                {collection.coverUrl ? (
                   
                  <img
                    src={collection.coverUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                <div className="relative flex h-full flex-col justify-end p-6">
                  <span className="w-fit rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur">
                    {collection._count.products} produk
                  </span>
                  <h3 className="mt-3 max-w-[18ch] font-display text-[22px] font-bold leading-tight tracking-tight">
                    {collection.title}
                  </h3>
                  {collection.description ? (
                    <p className="mt-1.5 line-clamp-2 max-w-sm text-[12px] leading-relaxed text-white/65">
                      {collection.description}
                    </p>
                  ) : null}
                  <span className="mt-3 flex items-center gap-1 text-[12px] font-semibold text-lime">
                    Lihat koleksi <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container-page mt-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr]">
          <div className="rounded-[1.4rem] bg-brand p-7 text-white md:p-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
              Newsletter
            </p>
            <h2 className="balance mt-3 max-w-[16ch] font-display text-[30px] font-bold leading-[1.05] tracking-tight md:text-[36px]">
              Satu email, semua yang baru.
            </h2>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-white/70">
              Produk baru sebelum publik, diskon khusus subscriber, dan catatan singkat yang
              berguna. Tanpa spam.
            </p>
            <div className="mt-6">
              <NewsletterForm />
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-white/60">
              {["Produk baru duluan", "Diskon subscriber", "Bisa unsubscribe"].map((item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <Check className="size-3" /> {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                  Sebelum beli
                </p>
                <h2 className="mt-2 text-[26px] font-bold tracking-tight">Pertanyaan umum</h2>
              </div>
              <Link href="/bantuan" className="text-[12.5px] font-semibold text-muted hover:text-ink">
                Hubungi support
              </Link>
            </div>
            <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white">
              {faqs.map((faq) => (
                <details key={faq.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-semibold [&::-webkit-details-marker]:hidden">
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
        </div>
      </section>
    </div>
  );
}
