"use client";

import { useState } from "react";
import { BadgeCheck, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

interface Verification {
  valid: boolean;
  status?: string;
  activationsUsed?: number;
  maxActivations?: number;
  expiresAt?: string | null;
  reason?: string;
}

const reasons: Record<string, string> = {
  invalid: "Kombinasi produk dan license key tidak ditemukan.",
  revoked: "Lisensi ini sudah dicabut.",
  activation_limit: "Batas aktivasi perangkat sudah tercapai. Hubungi support untuk reset.",
};

export function LicenseForm({ products }: { products: Array<{ slug: string; title: string }> }) {
  const [productSlug, setProductSlug] = useState(products[0]?.slug ?? "");
  const [key, setKey] = useState("");
  const [instanceId, setInstanceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Verification | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const verification = await apiFetch<Verification>("/api/licenses/verify", {
        body: { productSlug, key, instanceId },
      });
      setResult(verification);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Verifikasi gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-5 md:p-6">
        <div className="grid gap-4">
          <div>
            <Label htmlFor="product">Produk berlisensi</Label>
            <select
              id="product"
              value={productSlug}
              onChange={(event) => setProductSlug(event.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
            >
              {products.map((product) => (
                <option key={product.slug} value={product.slug}>
                  {product.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="key">License key</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                id="key"
                required
                value={key}
                onChange={(event) => setKey(event.target.value.toUpperCase())}
                placeholder="TV-XXXX-XXXX-XXXX"
                className="pl-9 font-mono"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="instance">ID perangkat / instance</Label>
            <Input
              id="instance"
              required
              value={instanceId}
              onChange={(event) => setInstanceId(event.target.value)}
              placeholder="macbook-rani atau nama server"
            />
            <p className="mt-1.5 text-[11px] text-muted">
              Gunakan ID yang stabil. ID berbeda dihitung sebagai aktivasi baru.
            </p>
          </div>
        </div>
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={loading || !key || !instanceId}>
          {loading ? <Loader2 className="animate-spin" /> : <ShieldAlert />} Verifikasi lisensi
        </Button>
      </form>

      {error ? <Alert variant="error">{error}</Alert> : null}

      {result ? (
        <div
          className={`rounded-2xl border p-5 ${
            result.valid ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                result.valid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              }`}
            >
              {result.valid ? <BadgeCheck className="size-5" /> : <ShieldAlert className="size-5" />}
            </span>
            <div>
              <p className={`text-[15px] font-bold ${result.valid ? "text-emerald-900" : "text-red-900"}`}>
                {result.valid ? "Lisensi valid" : "Lisensi tidak valid"}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink/70">
                {result.valid
                  ? "Aktivasi tercatat. Simpan ID perangkat ini untuk verifikasi berikutnya."
                  : reasons[result.reason ?? ""] ?? "Lisensi tidak dapat digunakan untuk produk ini."}
              </p>
              {result.valid ? (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-full bg-white px-2.5 py-1 font-semibold">
                    Aktivasi {result.activationsUsed}/{result.maxActivations}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-semibold">
                    Status {result.status}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
