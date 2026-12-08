import Link from "next/link";
import { ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { humanKind } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface CatalogState {
  q?: string;
  kind?: string;
  category?: string;
  min?: string;
  max?: string;
  sort?: string;
}

const kinds = ["template", "preset", "ebook", "course", "software", "bundle"] as const;

const prices = [
  { label: "Di bawah Rp100rb", min: undefined, max: "100000" },
  { label: "Rp100rb – Rp250rb", min: "100000", max: "250000" },
  { label: "Rp250rb – Rp500rb", min: "250000", max: "500000" },
  { label: "Di atas Rp500rb", min: "500000", max: undefined },
];

function makeHref(basePath: string, state: CatalogState, patch: CatalogState) {
  const merged = { ...state, ...patch };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function CatalogFilters({
  basePath,
  state,
  categories,
}: {
  basePath: string;
  state: CatalogState;
  categories: Array<{ slug: string; name: string; _count: { products: number } }>;
}) {
  const activeCount = [state.category, state.kind, state.min, state.max, state.q].filter(Boolean).length;

  return (
    <aside className="space-y-5 lg:sticky lg:top-32 lg:self-start">
      <div className="rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold">
            <SlidersHorizontal className="size-3.5" /> Filter
          </p>
          {activeCount > 0 ? (
            <Link href={basePath} className="text-[11px] font-semibold text-brand hover:underline">
              Reset
            </Link>
          ) : null}
        </div>

        <form action={basePath} className="relative mt-3">
          {state.category ? <input type="hidden" name="category" value={state.category} /> : null}
          <input
            name="q"
            defaultValue={state.q}
            placeholder="Cari di katalog…"
            className="h-9 w-full rounded-lg border border-line bg-mist/60 px-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white"
          />
        </form>

        <div className="mt-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Kategori</p>
          <div className="mt-2 space-y-0.5">
            <Link
              href={makeHref(basePath, state, { category: undefined })}
              className={cn(
                "flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px]",
                !state.category ? "bg-ink font-semibold text-white" : "text-ink/70 hover:bg-mist",
              )}
            >
              Semua kategori
            </Link>
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={makeHref(basePath, state, { category: category.slug })}
                className={cn(
                  "flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px]",
                  state.category === category.slug
                    ? "bg-ink font-semibold text-white"
                    : "text-ink/70 hover:bg-mist",
                )}
              >
                <span className="truncate">{category.name}</span>
                <span className={cn("text-[10px]", state.category === category.slug ? "text-white/50" : "text-muted")}>
                  {category._count.products}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Tipe produk</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {kinds.map((kind) => (
              <Link
                key={kind}
                href={makeHref(basePath, state, { kind: state.kind === kind ? undefined : kind })}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium",
                  state.kind === kind
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-white text-muted hover:border-ink/25 hover:text-ink",
                )}
              >
                {humanKind(kind)}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Harga</p>
          <div className="mt-2 space-y-0.5">
            {prices.map((price) => {
              const active = state.min === price.min && state.max === price.max;
              return (
                <Link
                  key={price.label}
                  href={makeHref(basePath, state, {
                    min: active ? undefined : price.min,
                    max: active ? undefined : price.max,
                  })}
                  className={cn(
                    "block rounded-lg px-2 py-1.5 text-[12px]",
                    active ? "bg-brand-soft font-semibold text-brand" : "text-ink/70 hover:bg-mist",
                  )}
                >
                  {price.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {activeCount > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {state.q ? (
            <Link
              href={makeHref(basePath, state, { q: undefined })}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium"
            >
              “{state.q}” <X className="size-3" />
            </Link>
          ) : null}
          {state.kind ? (
            <Link
              href={makeHref(basePath, state, { kind: undefined })}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium"
            >
              {humanKind(state.kind)} <X className="size-3" />
            </Link>
          ) : null}
          {state.category ? (
            <Link
              href={makeHref(basePath, state, { category: undefined })}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium"
            >
              {categories.find((category) => category.slug === state.category)?.name ?? state.category}
              <X className="size-3" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}

export function CatalogSort({
  basePath,
  state,
  total,
}: {
  basePath: string;
  state: CatalogState;
  total: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[12px] text-muted">
        <strong className="text-ink">{total}</strong> produk
        {state.q ? (
          <>
            {" "}untuk <strong className="text-ink">“{state.q}”</strong>
          </>
        ) : null}
      </p>
      <form action={basePath} className="flex items-center gap-2">
        {state.q ? <input type="hidden" name="q" value={state.q} /> : null}
        {state.category ? <input type="hidden" name="category" value={state.category} /> : null}
        {state.kind ? <input type="hidden" name="kind" value={state.kind} /> : null}
        {state.min ? <input type="hidden" name="min" value={state.min} /> : null}
        {state.max ? <input type="hidden" name="max" value={state.max} /> : null}
        <select
          name="sort"
          defaultValue={state.sort ?? "populer"}
          className="h-9 rounded-lg border border-line bg-white px-2.5 text-[12px] outline-none"
          aria-label="Urutkan produk"
        >
          <option value="populer">Paling populer</option>
          <option value="terbaru">Terbaru</option>
          <option value="harga-asc">Harga terendah</option>
          <option value="harga-desc">Harga tertinggi</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-lg bg-ink px-3 text-[11.5px] font-semibold text-white hover:bg-brand"
        >
          Terapkan
        </button>
      </form>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  makePageHref,
}: {
  page: number;
  totalPages: number;
  makePageHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (value) => value === 1 || value === totalPages || Math.abs(value - page) <= 1,
  );

  return (
    <div className="mt-10 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={makePageHref(page - 1)} className="rounded-lg border border-line bg-white px-3 py-2 text-[12px] font-medium hover:border-ink/30">
          Sebelumnya
        </Link>
      ) : null}
      {pages.map((value, index) => {
        const previous = pages[index - 1];
        return (
          <span key={value} className="flex items-center gap-1.5">
            {previous && value - previous > 1 ? <span className="px-1 text-muted">…</span> : null}
            <Link
              href={makePageHref(value)}
              className={cn(
                "grid size-9 place-items-center rounded-lg border text-[12px] font-semibold",
                value === page
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink hover:border-ink/30",
              )}
            >
              {value}
            </Link>
          </span>
        );
      })}
      {page < totalPages ? (
        <Link href={makePageHref(page + 1)} className="rounded-lg border border-line bg-white px-3 py-2 text-[12px] font-medium hover:border-ink/30">
          Berikutnya <ChevronRight className="inline size-3.5" />
        </Link>
      ) : null}
    </div>
  );
}
