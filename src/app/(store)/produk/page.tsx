import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, SearchX } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { CatalogFilters, CatalogSort, Pagination } from "@/components/store/catalog-filters";
import { Button } from "@/components/ui/button";
import { getCategories, searchProducts, type SortKey } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog produk digital",
  description:
    "Template, course, software, e-book, preset, dan bundle pilihan untuk kreator Indonesia.",
};

const SORTS: SortKey[] = ["populer", "terbaru", "harga-asc", "harga-desc"];

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? undefined;

  const state = {
    q: get("q"),
    kind: get("kind"),
    category: get("category"),
    min: get("min"),
    max: get("max"),
    sort: get("sort"),
  };
  const page = Math.max(1, Number(get("page") ?? "1") || 1);
  const sort = (SORTS.includes(state.sort as SortKey) ? state.sort : "populer") as SortKey;

  const [categories, result] = await Promise.all([
    getCategories(),
    searchProducts({
      q: state.q,
      category: state.category,
      kind: state.kind,
      min: state.min ? Number(state.min) : undefined,
      max: state.max ? Number(state.max) : undefined,
      sort,
      page,
      limit: 9,
    }),
  ]);

  const activeCategory = categories.find((category) => category.slug === state.category);

  function pageHref(next: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...state, sort, page: next })) {
      if (value) search.set(key, String(value));
    }
    return `/produk?${search.toString()}`;
  }

  return (
    <div className="container-page py-8 md:py-10">
      <nav className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <ChevronRight className="size-3" />
        <span className="text-ink">Katalog</span>
      </nav>

      <div className="mt-4 max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
          {result.total} produk terkurasi
        </p>
        <h1 className="mt-2 font-display text-[32px] font-bold tracking-tight md:text-[42px]">
          {activeCategory ? activeCategory.name : state.q ? `Hasil untuk “${state.q}”` : "Semua produk"}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          {activeCategory?.description ??
            "Aset digital yang siap dipakai: template, course, software, e-book, preset, dan bundle. Semua produk punya akses instan setelah pembayaran."}
        </p>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[236px_1fr]">
        <CatalogFilters basePath="/produk" state={{ ...state, sort }} categories={categories} />

        <div>
          <CatalogSort basePath="/produk" state={{ ...state, sort }} total={result.total} />

          {result.products.length === 0 ? (
            <div className="mt-6 grid place-items-center rounded-2xl border border-dashed border-line bg-mist/40 px-6 py-20 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white text-muted">
                <SearchX className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold">Tidak ada produk yang cocok.</h2>
              <p className="mt-1 max-w-sm text-[13px] text-muted">
                Coba kata kunci lain, longgarkan filter harga, atau lihat seluruh katalog.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href="/produk">Reset filter</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
              {result.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <Pagination page={result.page} totalPages={result.totalPages} makePageHref={pageHref} />
        </div>
      </div>
    </div>
  );
}
