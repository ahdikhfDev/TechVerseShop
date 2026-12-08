import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { formatIDR } from "@/lib/money";
import { humanKind } from "@/lib/format";
import type { ProductCard as ProductCardType } from "@/lib/catalog";
import { cn } from "@/lib/cn";

export function ProductCard({
  product,
  className,
}: {
  product: ProductCardType;
  className?: string;
}) {
  const price = product.prices[0];
  const compareAt = price?.compareAtAmount ?? null;
  const discount =
    compareAt && compareAt > (price?.amount ?? 0)
      ? Math.round((1 - (price?.amount ?? 0) / compareAt) * 100)
      : 0;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[1.15rem] border border-line bg-white transition duration-200 hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-[0_18px_40px_-24px_rgba(16,16,16,0.35)]",
        className,
      )}
    >
      <Link href={`/produk/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-mist">
        { }
        <img
          src={product.coverUrl}
          alt={product.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge variant="dark" className="backdrop-blur">
            {humanKind(product.kind)}
          </Badge>
          {product.featured ? <Badge variant="lime">Pilihan</Badge> : null}
        </div>
        {discount > 0 ? (
          <span className="absolute right-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </Link>

      <div className="absolute bottom-[calc(100%-0.5rem)] right-3 translate-y-1 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
        <AddToCartButton
          productId={product.id}
          compact
          variant="white"
          size="icon"
          className="size-9 border border-line shadow-md"
          aria-label="Tambah ke keranjang"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
          {product.category.name}
        </p>
        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight">
          <Link href={`/produk/${product.slug}`} className="hover:text-brand">
            {product.title}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="font-display text-[17px] font-bold leading-none">
              {formatIDR(price?.amount ?? 0)}
            </p>
            {compareAt && compareAt > (price?.amount ?? 0) ? (
              <p className="mt-1 text-[11px] text-muted line-through">{formatIDR(compareAt)}</p>
            ) : (
              <p className="mt-1 text-[11px] text-muted">Sekali bayar</p>
            )}
          </div>
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted">
            <Star className="size-3 fill-amber-400 text-amber-400" />
            {product.salesCount > 0 ? `${product.salesCount} terjual` : "Baru"}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ProductTileLink({ product }: { product: ProductCardType }) {
  return (
    <Link
      href={`/produk/${product.slug}`}
      className="group flex items-center gap-3 rounded-xl border border-line bg-white p-2.5 pr-3 transition hover:border-ink/20"
    >
      { }
      <img src={product.coverUrl} alt="" className="size-11 rounded-lg object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">{product.title}</span>
        <span className="text-[11px] text-muted">{formatIDR(product.prices[0]?.amount ?? 0)}</span>
      </span>
      <ArrowUpRight className="size-3.5 text-muted transition group-hover:text-ink" />
    </Link>
  );
}
