import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { getCollectionBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  return {
    title: collection?.title ?? "Koleksi",
    description: collection?.description ?? "Koleksi produk digital TechVerse.",
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection || !collection.isActive) notFound();

  return (
    <div className="container-page py-8 md:py-10">
      <nav className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <ChevronRight className="size-3" />
        <Link href="/koleksi" className="hover:text-ink">Koleksi</Link>
        <ChevronRight className="size-3" />
        <span className="text-ink">{collection.title}</span>
      </nav>

      <div className="relative mt-5 overflow-hidden rounded-[1.5rem] bg-ink text-white">
        {collection.coverUrl ? (
           
          <img src={collection.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
        <div className="relative max-w-2xl p-7 md:p-10">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur">
            Koleksi · {collection.products.length} produk
          </span>
          <h1 className="mt-4 font-display text-[32px] font-bold leading-tight tracking-tight md:text-[42px]">
            {collection.title}
          </h1>
          <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-white/70">
            {collection.description}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {collection.products.map(({ product }) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
