"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client-api";

export function ResendVerification() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function resend() {
    setLoading(true);
    try {
      await apiFetch("/api/auth/resend-verification", { method: "POST" });
      setSent(true);
      toast.success("Email verifikasi dikirim ulang.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button type="button" variant="outline" className="w-full" onClick={resend} disabled={loading || sent}>
      {loading ? <Loader2 className="animate-spin" /> : <Mail />}
      {sent ? "Email terkirim" : "Kirim ulang verifikasi"}
    </Button>
  );
}
