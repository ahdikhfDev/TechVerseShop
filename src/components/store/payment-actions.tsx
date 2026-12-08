"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RefreshCw, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client-api";

export function SimulatePaymentButton({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function simulate() {
    setLoading(true);
    try {
      await apiFetch(`/api/orders/${orderNumber}/simulate-payment`, { method: "POST" });
      toast.success("Pembayaran demo berhasil. Akses produk sudah aktif.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mensimulasikan pembayaran.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button type="button" size="lg" className="w-full" onClick={simulate} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Wallet />}
      Simulasikan pembayaran (demo)
    </Button>
  );
}

export function RetryPaymentButton({ orderNumber }: { orderNumber: string }) {
  const [loading, setLoading] = useState(false);

  async function retry() {
    setLoading(true);
    try {
      const result = await apiFetch<{ paymentUrl: string | null }>(
        `/api/orders/${orderNumber}/retry-payment`,
        { method: "POST" },
      );
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      toast.error("Pembayaran belum bisa dibuat. Hubungi support.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat pembayaran baru.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button type="button" size="lg" variant="outline" className="w-full" onClick={retry} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
      Buat tautan pembayaran baru
    </Button>
  );
}
