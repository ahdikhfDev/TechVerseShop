import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight, SearchX } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { CatalogFilters, CatalogSort, Pagination } from "@/components/store/catalog-filters";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/store/category-icon";
import { getCategories, getCategoryBySlug, searchProducts, type SortKey } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const SORTS: SortKey[] = ["populer", "terbaru", "harga-asc", "harga-desc"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return {
    title: category ? category.name : "Kategori",
    description: category?.description ?? "Kategori produk digital TechVerse.",
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const get = (key: string) => (Array.isArray(query[key]) ? query[key]?.[0] : query[key]) ?? undefined;
  const state = {
    q: get("q"),
    kind: get("kind"),
    category: undefined as string | undefined,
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
      category: slug,
      kind: state.kind,
      min: state.min ? Number(state.min) : undefined,
      max: state.max ? Number(state.max) : undefined,
      sort,
      page,
      limit: 9,
    }),
  ]);

  function pageHref(next: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...state, sort, page: next })) {
      if (value) search.set(key, String(value));
    }
    return `/kategori/${slug}?${search.toString()}`;
  }

  return (
    <div className="container-page py-8 md:py-10">
      <nav className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <ChevronRight className="size-3" />
        <Link href="/produk" className="hover:text-ink">Katalog</Link>
        <ChevronRight className="size-3" />
        <span className="text-ink">{category.name}</span>
      </nav>

      <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-line bg-mist/60 p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand shadow-sm">
            <CategoryIcon icon={category.icon} className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              {category._count.products} produk
            </p>
            <h1 className="mt-1 font-display text-[30px] font-bold tracking-tight md:text-[38px]">
              {category.name}
            </h1>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
              {category.description ??
                "Koleksi produk pilihan untuk kebutuhan ini, dikurasi manual oleh tim TechVerse."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[236px_1fr]">
        <CatalogFilters basePath={`/kategori/${slug}`} state={{ ...state, sort }} categories={categories} />

        <div>
          <CatalogSort basePath={`/kategori/${slug}`} state={{ ...state, sort }} total={result.total} />

          {result.products.length === 0 ? (
            <div className="mt-6 grid place-items-center rounded-2xl border border-dashed border-line bg-mist/40 px-6 py-20 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white text-muted">
                <SearchX className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold">Belum ada produk yang cocok.</h2>
              <p className="mt-1 max-w-sm text-[13px] text-muted">
                Coba kata kunci lain atau lihat kategori lain di katalog.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href="/produk">Semua produk</Link>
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
