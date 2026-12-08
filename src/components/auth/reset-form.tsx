"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/auth/reset", { body: { token, password } });
      toast.success("Password diperbarui. Silakan masuk.");
      router.push("/masuk");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal memperbarui password.");
      setLoading(false);
    }
  }

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
        <KeyRound className="size-6" />
      </span>
      <h1 className="mt-4 text-[28px] font-bold tracking-tight">Buat password baru.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Minimal 12 karakter. Setelah tersimpan, semua sesi lain akan dikeluarkan.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {error ? <Alert variant="error">{error}</Alert> : null}
        <div>
          <Label htmlFor="password">Password baru</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={12}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        <div>
          <Label htmlFor="confirm">Ulangi password</Label>
          <Input
            id="confirm"
            type="password"
            required
            minLength={12}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : null} Simpan password
        </Button>
        <p className="text-center text-[12px] text-muted">
          <Link href="/masuk" className="font-semibold text-ink hover:text-brand">Kembali ke masuk</Link>
        </p>
      </form>
    </div>
  );
}
