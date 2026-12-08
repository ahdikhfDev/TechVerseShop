"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { apiFetch } from "@/lib/client-api";

export function ContactForm({
  initialName = "",
  initialEmail = "",
  initialOrder = "",
  initialProduct = "",
}: {
  initialName?: string;
  initialEmail?: string;
  initialOrder?: string;
  initialProduct?: string;
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [message, setMessage] = useState(
    initialProduct ? `Halo, saya ingin bertanya tentang produk “${initialProduct}”.` : "",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/contact", {
        body: { name, email, orderNumber, message },
      });
      setDone(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal mengirim pesan.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white text-emerald-600">
          <CheckCircle2 className="size-6" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-emerald-900">Pesan terkirim.</h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-800/80">
          Tim support membalas lewat email pada hari kerja. Sertakan nomor pesanan jika ada
          pertanyaan lanjutan.
        </p>
        <Button variant="outline" size="sm" className="mt-4 bg-white" onClick={() => setDone(false)}>
          Kirim pesan lain
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 className="text-[17px] font-bold">Kirim pesan</h2>
      <p className="mt-1 text-[12px] text-muted">Kami biasanya membalas dalam 1×24 jam kerja.</p>
      <div className="mt-4 grid gap-3">
        {error ? <Alert variant="error">{error}</Alert> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="contact-name">Nama</Label>
            <Input id="contact-name" required value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <Label htmlFor="contact-email">Email</Label>
            <Input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="contact-order">Nomor pesanan (opsional)</Label>
          <Input
            id="contact-order"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="TV-XXXXXX-XXXX"
          />
        </div>
        <div>
          <Label htmlFor="contact-message">Pesan</Label>
          <Textarea
            id="contact-message"
            required
            minLength={10}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ceritakan kendala atau pertanyaanmu…"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <Send />} Kirim pesan
        </Button>
      </div>
    </form>
  );
}
