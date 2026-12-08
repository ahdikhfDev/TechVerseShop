import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getCollections } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Koleksi kurasi",
  description: "Paket produk digital yang dikurasi untuk momen dan kebutuhan tertentu.",
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="container-page py-10">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Koleksi</p>
      <h1 className="mt-2 max-w-2xl font-display text-[34px] font-bold tracking-tight md:text-[44px]">
        Paket yang disusun untuk tujuan tertentu.
      </h1>
      <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
        Bukan sekadar daftar produk. Setiap koleksi dipilih agar kamu bisa langsung mulai tanpa
        bingung memilih satu per satu.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
          <Link
            key={collection.id}
            href={`/koleksi/${collection.slug}`}
            className="group overflow-hidden rounded-[1.25rem] border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-ink">
              {collection.coverUrl ? (
                 
                <img
                  src={collection.coverUrl}
                  alt=""
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              ) : null}
              <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur">
                {collection._count.products} produk
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 p-5">
              <div>
                <h2 className="text-[16px] font-bold leading-snug">{collection.title}</h2>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted">
                  {collection.description}
                </p>
              </div>
              <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted transition group-hover:text-brand" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
