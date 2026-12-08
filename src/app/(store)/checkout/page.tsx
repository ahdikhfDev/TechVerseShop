import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CheckoutForm } from "@/components/store/checkout-form";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth/session";
import { getExistingCart, serializeCart } from "@/lib/commerce/cart";
import { formatIDR } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  const cart = await getExistingCart(user?.id);
  if (!cart || cart.items.length === 0) redirect("/keranjang");
  const serialized = await serializeCart(cart);

  return (
    <div className="container-page py-8 md:py-10">
      <Link href="/keranjang" className="inline-flex items-center gap-1 text-[12px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Kembali ke keranjang
      </Link>
      <h1 className="mt-2 text-[30px] font-bold tracking-tight md:text-[36px]">Checkout</h1>
      <p className="mt-1.5 text-[13px] text-muted">
        Satu langkah lagi. Akses produk aktif otomatis setelah pembayaran terkonfirmasi.
      </p>

      {user && !user.emailVerifiedAt ? (
        <Alert variant="info" className="mt-5" title="Email belum terverifikasi">
          Kamu tetap bisa membeli produk. Verifikasi email diperlukan untuk langganan All-Access.{" "}
          <Link href="/verifikasi" className="font-semibold underline">Verifikasi sekarang</Link>.
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <CheckoutForm
          cart={serialized}
          user={user ? { name: user.name, email: user.email, verified: Boolean(user.emailVerifiedAt) } : null}
        />

        <aside>
          <div className="sticky top-32 rounded-2xl border border-line bg-white p-5">
            <h2 className="text-[15px] font-bold">Pesanan kamu</h2>
            <div className="mt-4 space-y-3">
              {serialized.items.map((item) => (
                <div key={item.productId} className="flex gap-3">
                  { }
                  <img src={item.coverUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[12px] font-medium leading-snug">{item.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">{item.categoryName}</p>
                  </div>
                  <p className="shrink-0 text-[12px] font-semibold">{formatIDR(item.price)}</p>
                </div>
              ))}
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatIDR(serialized.subtotal)}</dd>
              </div>
              {serialized.discountTotal > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Diskon {serialized.coupon?.code}</dt>
                  <dd className="font-semibold">-{formatIDR(serialized.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-[20px] font-bold">{formatIDR(serialized.total)}</dd>
              </div>
            </dl>
            <div className="mt-4 rounded-xl bg-mist p-3 text-[11px] leading-relaxed text-muted">
              <p className="flex items-center gap-1.5 font-semibold text-ink">
                <ShieldCheck className="size-3.5 text-emerald-600" /> Akses instan
              </p>
              <p className="mt-1">
                File disimpan di storage privat. Tautan unduhan dibuat khusus untuk akunmu dan
                kedaluwarsa otomatis.
              </p>
            </div>
            {serialized.coupon ? (
              <p className="mt-3 text-[10.5px] text-muted">
                Kupon {serialized.coupon.code} sudah diterapkan. Ubah kupon di halaman keranjang.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
