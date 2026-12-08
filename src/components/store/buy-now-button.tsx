"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client-api";

export function BuyNowButton({ productId }: { productId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function buy() {
    setLoading(true);
    try {
      await apiFetch("/api/cart", { body: { productId } });
      router.push("/checkout");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memulai checkout.");
      setLoading(false);
    }
  }

  return (
    <Button type="button" size="lg" variant="ink" className="w-full" onClick={buy} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : null}
      Beli sekarang <ArrowRight />
    </Button>
  );
}
