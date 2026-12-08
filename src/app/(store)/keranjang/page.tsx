import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ProductCard } from "@/components/store/product-card";
import { CouponForm } from "@/components/store/coupon-form";
import { RemoveCartItem } from "@/components/store/remove-cart-item";
import { getCurrentUser } from "@/lib/auth/session";
import { getExistingCart, serializeCart } from "@/lib/commerce/cart";
import { getTrendingProducts } from "@/lib/catalog";
import { formatIDR } from "@/lib/money";
import { humanKind } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Keranjang" };

export default async function CartPage() {
  const user = await getCurrentUser();
  const cart = await getExistingCart(user?.id);
  const serialized = cart && cart.items.length > 0 ? await serializeCart(cart) : null;

  if (!serialized) {
    const recommended = await getTrendingProducts(4);
    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-lg rounded-[1.5rem] border border-line bg-white p-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
            <ShoppingBag className="size-7" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Keranjang masih kosong.</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Mulai dari produk yang paling sering dicari, atau jelajahi seluruh katalog.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Button asChild size="lg">
              <Link href="/produk">
                Jelajahi katalog <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/all-access">
                <Sparkles /> All-Access
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-14">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold">Sedang ramai</h2>
            <Link href="/produk" className="text-[12.5px] font-semibold text-muted hover:text-ink">
              Semua produk
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {recommended.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/produk" className="inline-flex items-center gap-1 text-[12px] font-semibold text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" /> Lanjut belanja
          </Link>
          <h1 className="mt-2 text-[30px] font-bold tracking-tight md:text-[36px]">
            Keranjang <span className="text-muted">({serialized.count})</span>
          </h1>
        </div>
        <p className="text-[12px] text-muted">Harga final dihitung ulang saat checkout.</p>
      </div>

      {serialized.items.some((item) => item.priceChanged) ? (
        <Alert variant="warning" className="mt-5">
          Harga salah satu produk berubah sejak ditambahkan. Hapus lalu tambahkan ulang agar total
          terbaru diterapkan.
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          {serialized.items.map((item) => (
            <article key={item.productId} className="flex gap-4 rounded-2xl border border-line bg-white p-3.5">
              <Link href={`/produk/${item.slug}`} className="shrink-0">
                { }
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  className="aspect-[4/3] w-28 rounded-xl object-cover sm:w-36"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {item.categoryName} · {humanKind(item.kind)}
                    </p>
                    <h2 className="mt-1 line-clamp-2 text-[14px] font-semibold leading-snug">
                      <Link href={`/produk/${item.slug}`} className="hover:text-brand">
                        {item.title}
                      </Link>
                    </h2>
                  </div>
                  <p className="shrink-0 font-display text-[15px] font-bold">{formatIDR(item.price)}</p>
                </div>
                {item.priceChanged ? (
                  <p className="mt-2 text-[11px] font-medium text-amber-700">
                    Harga berubah dari {formatIDR(item.priceSnapshot)}.
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="rounded-full bg-mist px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                    Akses permanen
                  </span>
                  <RemoveCartItem productId={item.productId} />
                </div>
              </div>
            </article>
          ))}

          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="mb-2 text-[12px] font-semibold">Punya kode kupon?</p>
            <CouponForm applied={serialized.coupon} />
            <p className="mt-2 text-[10.5px] text-muted">
              Coba <code className="rounded bg-mist px-1 py-0.5">LAUNCH25</code> untuk diskon 25%
              (min. belanja Rp100.000).
            </p>
          </div>
        </div>

        <aside>
          <div className="sticky top-32 rounded-2xl border border-line bg-white p-5">
            <h2 className="text-[15px] font-bold">Ringkasan</h2>
            <dl className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium">{formatIDR(serialized.subtotal)}</dd>
              </div>
              {serialized.discountTotal > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Diskon {serialized.coupon ? `(${serialized.coupon.code})` : ""}</dt>
                  <dd className="font-semibold">-{formatIDR(serialized.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-line pt-3">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-[20px] font-bold">{formatIDR(serialized.total)}</dd>
              </div>
            </dl>
            <Button asChild size="lg" className="mt-5 w-full">
              <Link href="/checkout">
                Lanjut ke checkout <ArrowRight />
              </Link>
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-muted">
              <ShieldCheck className="size-3.5 text-emerald-600" /> Pembayaran diproses Midtrans
            </p>
            <p className="mt-4 text-[11px] leading-relaxed text-muted">
              Produk digital tidak dikenakan ongkir. Setelah bayar, akses dan file langsung tersedia
              di library.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
