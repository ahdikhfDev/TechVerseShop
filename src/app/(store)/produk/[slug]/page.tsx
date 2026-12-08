import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  BadgeCheck,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Download,
  FileArchive,
  KeyRound,
  Layers,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { BuyNowButton } from "@/components/store/buy-now-button";
import { ProductCard } from "@/components/store/product-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessProduct, hasEntitlement } from "@/lib/access";
import { getPlans, getProductBySlug, getRelatedProducts, priceOfProduct } from "@/lib/catalog";
import { formatIDR } from "@/lib/money";
import { formatDate } from "@/lib/date";
import { humanKind } from "@/lib/format";
import { richText } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produk tidak ditemukan" };
  return {
    title: product.seoTitle ?? product.title,
    description: product.seoDescription ?? product.shortDescription,
    openGraph: {
      title: product.title,
      description: product.shortDescription,
      images: [{ url: product.coverUrl }],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || product.status !== "published") notFound();

  const user = await getCurrentUser();
  const [related, plans, owned, access] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId, 4),
    getPlans(),
    user ? hasEntitlement({ userId: user.id, email: user.email }, product.id) : Promise.resolve(false),
    user
      ? canAccessProduct(
          { userId: user.id, email: user.email },
          { id: product.id, includedInSubscription: product.includedInSubscription },
        )
      : Promise.resolve(false),
  ]);

  const { price, compareAt } = priceOfProduct(product);
  const discount = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const monthly = plans.find((plan) => plan.interval === "monthly");
  const files = product.releases[0]?.files ?? [];
  const totalLessons = product.modules.reduce((sum, module) => sum + module.lessons.length, 0);

  return (
    <div className="container-page py-8 md:py-10">
      <nav className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <ChevronRight className="size-3" />
        <Link href="/produk" className="hover:text-ink">Katalog</Link>
        <ChevronRight className="size-3" />
        <Link href={`/kategori/${product.category.slug}`} className="hover:text-ink">
          {product.category.name}
        </Link>
        <ChevronRight className="size-3" />
        <span className="max-w-[240px] truncate text-ink">{product.title}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-5">
          <div className="relative overflow-hidden rounded-[1.4rem] border border-line bg-mist">
            { }
            <img src={product.coverUrl} alt={product.title} className="aspect-[4/3] w-full object-cover" />
            <div className="absolute left-3 top-3 flex gap-1.5">
              <Badge variant="dark">{humanKind(product.kind)}</Badge>
              {product.featured ? <Badge variant="lime">Pilihan editor</Badge> : null}
            </div>
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-medium text-white backdrop-blur">
                v{product.version}
              </span>
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-medium text-white backdrop-blur">
                {files.length > 0 ? `${files.length} file` : "Akses sesuai paket"}
              </span>
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-medium text-white backdrop-blur">
                Update {formatDate(product.updatedAt, "MMM yyyy")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { icon: Zap, label: "Akses instan" },
              { icon: FileArchive, label: "File privat" },
              { icon: ShieldCheck, label: "Pembayaran aman" },
              { icon: Clock3, label: "Update minor" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[11.5px] font-medium">
                <item.icon className="size-4 text-brand" /> {item.label}
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
            <h2 className="text-xl font-bold tracking-tight">Tentang produk</h2>
            <div
              className="prose-tv mt-3"
              dangerouslySetInnerHTML={{ __html: richText(product.description) }}
            />
            {product.tags.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
                {product.tags.map(({ tag }) => (
                  <span key={tag.id} className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-medium text-muted">
                    {tag.name}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          {product.kind === "course" && product.modules.length > 0 ? (
            <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Kurikulum</h2>
                  <p className="mt-1 text-[12px] text-muted">
                    {product.modules.length} modul · {totalLessons} lesson ·{" "}
                    {Math.round(
                      product.modules.reduce(
                        (sum, module) =>
                          sum + module.lessons.reduce((s, lesson) => s + (lesson.durationSeconds ?? 0), 0),
                        0,
                      ) / 60,
                    )}{" "}
                    menit
                  </p>
                </div>
                {access ? (
                  <Button asChild size="sm">
                    <Link href={`/library/${product.slug}`}>
                      <PlayCircle /> Buka course
                    </Link>
                  </Button>
                ) : (
                  <Badge variant="outline">
                    <Lock className="size-3" /> Akses setelah beli
                  </Badge>
                )}
              </div>
              <div className="mt-5 space-y-3">
                {product.modules.map((module, moduleIndex) => (
                  <div key={module.id} className="overflow-hidden rounded-xl border border-line">
                    <div className="flex items-center justify-between bg-mist/60 px-4 py-2.5">
                      <p className="text-[12.5px] font-semibold">
                        {moduleIndex + 1}. {module.title}
                      </p>
                      <span className="text-[10.5px] text-muted">{module.lessons.length} lesson</span>
                    </div>
                    <ul className="divide-y divide-line">
                      {module.lessons.map((lesson) => (
                        <li key={lesson.id} className="flex items-center gap-2.5 px-4 py-2.5">
                          {lesson.isPreview ? (
                            <PlayCircle className="size-4 shrink-0 text-brand" />
                          ) : (
                            <Lock className="size-3.5 shrink-0 text-muted" />
                          )}
                          <span className="flex-1 text-[12px]">{lesson.title}</span>
                          {lesson.isPreview ? (
                            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9.5px] font-bold text-brand">
                              Preview
                            </span>
                          ) : null}
                          <span className="text-[10.5px] text-muted">
                            {Math.round((lesson.durationSeconds ?? 0) / 60)} mnt
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {product.bundleItems.length > 0 ? (
            <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
                <Layers className="size-5 text-brand" /> Isi bundle
              </h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {product.bundleItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/produk/${item.includedProduct.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-line p-2.5 transition hover:border-brand/35"
                  >
                    { }
                    <img
                      src={item.includedProduct.coverUrl}
                      alt=""
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[12px] font-semibold">{item.includedProduct.title}</p>
                      <p className="text-[10.5px] text-muted">
                        {humanKind(item.includedProduct.kind)} ·{" "}
                        {formatIDR(item.includedProduct.prices[0]?.amount ?? 0)}
                      </p>
                    </div>
                    <Check className="size-4 text-emerald-600" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {product.faqs.length > 0 ? (
            <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <h2 className="text-xl font-bold tracking-tight">Pertanyaan umum</h2>
              <div className="mt-4 divide-y divide-line">
                {product.faqs.map((faq) => (
                  <details key={faq.id} className="group py-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                      {faq.question}
                      <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside>
          <div className="sticky top-32 space-y-4">
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge>{product.category.name}</Badge>
                {product.includedInSubscription ? (
                  <Badge variant="outline">
                    <Sparkles className="size-3" /> All-Access
                  </Badge>
                ) : null}
                {product.licenseRequired ? (
                  <Badge variant="outline">
                    <KeyRound className="size-3" /> Lisensi
                  </Badge>
                ) : null}
              </div>
              <h1 className="mt-3 text-[24px] font-bold leading-tight tracking-tight">
                {product.title}
              </h1>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{product.shortDescription}</p>

              <div className="mt-4 flex items-center gap-3 text-[11.5px] text-muted">
                <span className="flex items-center gap-1">
                  <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  {product.salesCount} terjual
                </span>
                <span className="size-1 rounded-full bg-line" />
                <span>v{product.version}</span>
                <span className="size-1 rounded-full bg-line" />
                <span>{humanKind(product.kind)}</span>
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <div className="flex items-end gap-2">
                  <p className="font-display text-[30px] font-bold leading-none">{formatIDR(price)}</p>
                  {compareAt && compareAt > price ? (
                    <p className="pb-0.5 text-[13px] text-muted line-through">{formatIDR(compareAt)}</p>
                  ) : null}
                  {discount > 0 ? (
                    <span className="mb-0.5 rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-bold text-brand">
                      -{discount}%
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] text-muted">Sekali bayar · akses permanen</p>
              </div>

              {owned ? (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12px] font-semibold text-emerald-800">
                    <BadgeCheck className="size-4" /> Produk ini sudah ada di akunmu
                  </div>
                  <Button asChild size="lg" className="w-full">
                    <Link href="/library">
                      <BookOpen /> Buka library
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  <AddToCartButton productId={product.id} size="lg" className="w-full" />
                  <BuyNowButton productId={product.id} />
                </div>
              )}

              {!owned && access ? (
                <p className="mt-3 rounded-lg bg-brand-soft/60 px-3 py-2 text-[10.5px] font-medium text-brand">
                  Kamu punya akses lewat All-Access. Membeli produk memberi akses permanen.
                </p>
              ) : null}

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-muted">
                <Lock className="size-3" /> Pembayaran aman · akses otomatis setelah bayar
              </p>

              <div className="mt-5 space-y-2 rounded-xl bg-mist p-3.5">
                {[
                  { icon: Download, text: `${files.length || 1} file siap unduh` },
                  { icon: Zap, text: "Tautan unduhan privat & singkat" },
                  {
                    icon: KeyRound,
                    text: product.licenseRequired
                      ? `Lisensi ${product.maxActivations} perangkat`
                      : "Lisensi standar satu pengguna",
                  },
                  { icon: BadgeCheck, text: "Update versi di library" },
                ].map((item) => (
                  <p key={item.text} className="flex items-start gap-2 text-[11.5px] text-ink/75">
                    <item.icon className="mt-0.5 size-3.5 shrink-0 text-brand" /> {item.text}
                  </p>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                <Link href="/refund" className="hover:text-ink">Kebijakan refund</Link>
                <Link href={`/bantuan?product=${encodeURIComponent(product.title)}`} className="font-semibold text-brand hover:underline">
                  Tanya produk
                </Link>
              </div>
            </div>

            {product.includedInSubscription && !owned ? (
              <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white">
                <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-brand/40 blur-2xl" />
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
                  <Sparkles className="size-3.5" /> All-Access
                </p>
                <p className="mt-2 text-[13px] font-semibold leading-snug">
                  Produk ini termasuk dalam langganan All-Access.
                </p>
                <p className="mt-1 text-[11.5px] text-white/60">
                  Mulai {formatIDR(monthly?.price ?? 99000)}/bulan. Batalkan kapan saja.
                </p>
                <Button asChild size="sm" variant="white" className="mt-3 w-full">
                  <Link href="/all-access">Lihat All-Access</Link>
                </Button>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Serupa</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">Mungkin kamu suka</h2>
            </div>
            <Link href={`/kategori/${product.category.slug}`} className="text-[12.5px] font-semibold text-muted hover:text-ink">
              Lihat kategori
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
