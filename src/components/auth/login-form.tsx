"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

interface LoginResponse {
  user: { id: string; name: string; email: string; role: string };
}

const demoAccounts = [
  { label: "Customer", email: "customer@techverse.local", password: "techverse-customer-2026" },
  { label: "Admin", email: "admin@techverse.local", password: "techverse-admin-2026" },
  { label: "Support", email: "support@techverse.local", password: "techverse-support-2026" },
];

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const target = next ?? "";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<LoginResponse>("/api/auth/login", {
        body: { email, password, remember },
      });
      toast.success(`Selamat datang, ${result.user.name.split(" ")[0]}.`);
      const fallback = result.user.role === "customer" ? "/library" : "/admin";
      router.push(target || fallback);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal masuk.");
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Masuk</p>
      <h1 className="mt-2 text-[30px] font-bold tracking-tight">Lanjutkan dari library kamu.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Belum punya akun?{" "}
        <Link href={`/daftar${target ? `?next=${encodeURIComponent(target)}` : ""}`} className="font-semibold text-ink hover:text-brand">
          Buat akun gratis
        </Link>
        .
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? <Alert variant="error">{error}</Alert> : null}
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@email.com"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/lupa-password" className="mb-1.5 text-[11.5px] font-semibold text-brand hover:underline">
              Lupa password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••••••"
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
        </div>
        <label className="flex items-center gap-2 text-[12.5px] text-muted">
          <Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)} />
          Ingat saya di perangkat ini
        </label>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <LogIn />} Masuk
        </Button>
      </form>

      <div className="mt-7 rounded-xl border border-dashed border-line bg-mist/60 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Akun demo</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
              }}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-brand/40 hover:text-brand"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          Klik salah satu untuk mengisi kredensial demo, lalu tekan Masuk.
        </p>
      </div>
    </div>
  );
}
