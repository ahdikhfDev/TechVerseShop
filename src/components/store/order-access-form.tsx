"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/client-api";

export function OrderAccessForm({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await apiFetch(`/api/orders/${orderNumber}/access`, { body: { email } });
      toast.success("Akses pesanan terbuka.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Akses gagal.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <p className="text-[12.5px] leading-relaxed text-muted">
        Masukkan email yang dipakai saat checkout untuk membuka pesanan ini. Atau masuk ke akun
        yang membeli.
      </p>
      <div className="relative">
        <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email pembeli"
          className="pl-9"
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : null} Buka pesanan
      </Button>
    </form>
  );
}
