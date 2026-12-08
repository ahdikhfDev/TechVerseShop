"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, CreditCard, Loader2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldHint, Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";
import { formatIDR } from "@/lib/money";
import type { SerializedCart } from "@/lib/commerce/cart";

interface CheckoutResponse {
  orderNumber: string;
  status: string;
  total: number;
  paymentUrl: string | null;
  providerUnavailable: boolean;
}

export function CheckoutForm({
  cart,
  user,
}: {
  cart: SerializedCart;
  user: { name: string; email: string; verified: boolean } | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState("");
  const [accept, setAccept] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<CheckoutResponse>("/api/checkout", {
        body: {
          email,
          name,
          phone,
          couponCode: cart.coupon?.code ?? "",
          createAccount: user ? false : createAccount,
          password: createAccount ? password : "",
          acceptTerms: accept,
          idempotencyKey,
        },
      });
      if (result.paymentUrl) {
        toast.success("Pesanan dibuat. Lanjutkan pembayaran.");
        window.location.href = result.paymentUrl;
        return;
      }
      toast.success("Pesanan aktif. Akses produk sudah tersedia.");
      router.push(`/order/${result.orderNumber}`);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Checkout gagal.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert variant="error">{error}</Alert> : null}

      <section className="rounded-2xl border border-line bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold">1 · Kontak pembeli</h2>
          {user ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700">
              Masuk sebagai {user.name.split(" ")[0]}
            </span>
          ) : (
            <Link href="/masuk?next=/checkout" className="text-[11.5px] font-semibold text-brand hover:underline">
              Sudah punya akun?
            </Link>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Nama lengkap</Label>
            <Input
              id="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama penerima akses"
              autoComplete="name"
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              disabled={Boolean(user)}
            />
            <FieldHint>
              {user ? "Email mengikuti akun yang sedang masuk." : "Tautan akses dan invoice dikirim ke email ini."}
            </FieldHint>
          </div>
          <div>
            <Label htmlFor="phone">Nomor WhatsApp (opsional)</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0812xxxxxxx"
              autoComplete="tel"
            />
            <FieldHint>Dipakai hanya jika support perlu menghubungi.</FieldHint>
          </div>
        </div>

        {!user ? (
          <div className="mt-4 rounded-xl border border-dashed border-line bg-mist/50 p-4">
            <label className="flex items-start gap-2 text-[12.5px] font-medium">
              <Checkbox
                className="mt-0.5"
                checked={createAccount}
                onChange={(event) => setCreateAccount(event.target.checked)}
              />
              Buat akun sekaligus (opsional)
            </label>
            {createAccount ? (
              <div className="mt-3">
                <Label htmlFor="password">Password akun</Label>
                <Input
                  id="password"
                  type="password"
                  minLength={12}
                  required={createAccount}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 12 karakter"
                  autoComplete="new-password"
                />
                <FieldHint>Dengan akun, semua pembelian tersimpan di library.</FieldHint>
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] text-muted">
                Tanpa akun, kamu tetap bisa membeli dan mengunduh lewat tautan pesanan.
              </p>
            )}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-[15px] font-bold">2 · Metode pembayaran</h2>
        <div className="mt-4 flex items-start gap-3 rounded-xl border-2 border-brand bg-brand-soft/30 p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-white text-brand">
            <CreditCard className="size-5" />
          </span>
          <div className="flex-1">
            <p className="text-[13px] font-semibold">Midtrans · QRIS, e-wallet, VA</p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Pilih metode konkret di halaman pembayaran. Pesanan kedaluwarsa dalam 60 menit.
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {["QRIS", "GoPay", "OVO", "BCA VA", "Mandiri"].map((method) => (
                <span key={method} className="rounded border border-line bg-white px-1.5 py-0.5 text-[9.5px] font-semibold text-muted">
                  {method}
                </span>
              ))}
            </div>
          </div>
          <Check className="size-5 text-brand" />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted">
          <LockKeyhole className="size-3.5" /> Transaksi diproses aman oleh Midtrans. TechVerse tidak
          menyimpan data kartu.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-[15px] font-bold">3 · Konfirmasi</h2>
        <div className="mt-4 space-y-2 text-[12.5px] text-muted">
          {cart.items.map((item) => (
            <div key={item.productId} className="flex items-start justify-between gap-3">
              <span className="line-clamp-2">{item.title}</span>
              <span className="shrink-0 font-medium text-ink">{formatIDR(item.price)}</span>
            </div>
          ))}
          {cart.discountTotal > 0 ? (
            <div className="flex justify-between border-t border-line pt-2 text-emerald-700">
              <span>Diskon {cart.coupon?.code}</span>
              <span className="font-semibold">-{formatIDR(cart.discountTotal)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-line pt-2 text-ink">
            <span className="font-semibold">Total</span>
            <span className="font-display text-[18px] font-bold">{formatIDR(cart.total)}</span>
          </div>
        </div>
        <label className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
          <Checkbox
            className="mt-0.5"
            checked={accept}
            onChange={(event) => setAccept(event.target.checked)}
            required
          />
          <span>
            Saya setuju dengan{" "}
            <Link href="/syarat" className="font-semibold text-ink underline">syarat & ketentuan</Link>,{" "}
            <Link href="/refund" className="font-semibold text-ink underline">kebijakan refund</Link>, dan
            lisensi produk digital.
          </span>
        </label>
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={loading || !accept}>
          {loading ? <Loader2 className="animate-spin" /> : <LockKeyhole />} Bayar {formatIDR(cart.total)}
        </Button>
        <p className="mt-2 text-center text-[10.5px] text-muted">
          Dengan menekan tombol, pesanan dibuat dan kamu diarahkan ke pembayaran.
        </p>
      </section>
    </form>
  );
}
