"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/client-api";

export function CouponForm({ applied }: { applied: { code: string; discount: number } | null }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function apply(event: React.FormEvent) {
    event.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    try {
      await apiFetch("/api/cart/coupon", { body: { code: code.trim() } });
      toast.success("Kupon diterapkan.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kupon tidak berlaku.");
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    setLoading(true);
    try {
      await apiFetch("/api/cart/coupon", { method: "DELETE" });
      toast.success("Kupon dihapus.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus kupon.");
    } finally {
      setLoading(false);
    }
  }

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold text-emerald-800">
          <Tag className="size-4" /> {applied.code} aktif
        </span>
        <button
          type="button"
          onClick={remove}
          disabled={loading}
          className="flex items-center gap-1 text-[11.5px] font-medium text-emerald-700 hover:underline"
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />} Hapus
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={apply} className="flex items-center gap-2">
      <div className="relative flex-1">
        <Tag className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="Kode kupon, mis. LAUNCH25"
          className="h-10 pl-9 text-[12.5px]"
        />
      </div>
      <Button type="submit" size="sm" variant="ink" disabled={loading || !code.trim()}>
        {loading ? <Loader2 className="animate-spin" /> : null} Pakai
      </Button>
    </form>
  );
}
