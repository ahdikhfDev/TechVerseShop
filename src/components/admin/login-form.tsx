"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@techverse.local");
  const [password, setPassword] = useState("techverse-admin-2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<{ user: { role: string } }>("/api/auth/login", {
        body: { email, password, remember: true },
      });
      if (result.user.role === "customer") {
        setError("Akun ini bukan staff. Masuk lewat halaman pelanggan.");
        setLoading(false);
        return;
      }
      toast.success("Selamat datang di control room.");
      router.push("/admin");
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Gagal masuk.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div>
        <Label htmlFor="admin-email">Email staff</Label>
        <Input
          id="admin-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />
      </div>
      <div>
        <Label htmlFor="admin-password">Password</Label>
        <Input
          id="admin-password"
          type="password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <LogIn />} Masuk
      </Button>
      <p className="text-center text-[10px] text-muted">
        Demo: admin@techverse.local · support@techverse.local
      </p>
    </form>
  );
}
