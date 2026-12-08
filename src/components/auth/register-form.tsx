"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [newsletter, setNewsletter] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/auth/register", {
        body: { name, email, password, newsletterOptIn: newsletter },
      });
      toast.success("Akun dibuat. Cek email verifikasi di inbox.");
      router.push(next || "/library");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal membuat akun.");
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Daftar</p>
      <h1 className="mt-2 text-[30px] font-bold tracking-tight">Mulai library-mu hari ini.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Sudah punya akun?{" "}
        <Link href={`/masuk${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink hover:text-brand">
          Masuk di sini
        </Link>
        .
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? <Alert variant="error">{error}</Alert> : null}
        <div>
          <Label htmlFor="name">Nama lengkap</Label>
          <Input
            id="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nama kamu"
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
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={show ? "text" : "password"}
              required
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimal 12 karakter"
              autoComplete="new-password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">Gunakan minimal 12 karakter. Jangan pakai password yang sama dengan akun lain.</p>
        </div>
        <label className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
          <Checkbox
            className="mt-0.5"
            checked={newsletter}
            onChange={(event) => setNewsletter(event.target.checked)}
          />
          Kirimi saya update produk dan promo. Bisa berhenti kapan saja.
        </label>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <UserPlus />} Buat akun
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-muted">
          Dengan mendaftar, kamu setuju dengan{" "}
          <Link href="/syarat" className="underline hover:text-ink">syarat</Link> dan{" "}
          <Link href="/privasi" className="underline hover:text-ink">kebijakan privasi</Link>.
        </p>
      </form>
    </div>
  );
}
