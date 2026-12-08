"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<{ message: string }>("/api/auth/forgot", { body: { email } });
      setDone(true);
      setError(null);
      toast.success(result.message);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal mengirim tautan.");
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div>
        <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
          <MailCheck className="size-6" />
        </span>
        <h1 className="mt-4 text-[28px] font-bold tracking-tight">Cek inbox kamu.</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Jika <strong className="text-ink">{email}</strong> terdaftar, kami sudah mengirim tautan
          reset password. Tautan berlaku 60 menit dan hanya bisa dipakai sekali.
        </p>
        <Alert variant="info" className="mt-5">
          Di mode demo, email tidak keluar ke internet. Buka <code>storage/outbox</code> untuk
          melihat email yang dihasilkan, atau gunakan tautan di log server.
        </Alert>
        <Button asChild className="mt-6 w-full" size="lg">
          <Link href="/masuk">Kembali ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Reset password</p>
      <h1 className="mt-2 text-[30px] font-bold tracking-tight">Lupa password?</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Masukkan email akunmu. Kami kirim tautan untuk membuat password baru.
      </p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? <Alert variant="error">{error}</Alert> : null}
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
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : null} Kirim tautan reset
        </Button>
        <p className="text-center text-[12px] text-muted">
          Ingat password?{" "}
          <Link href="/masuk" className="font-semibold text-ink hover:text-brand">Masuk</Link>
        </p>
      </form>
    </div>
  );
}
