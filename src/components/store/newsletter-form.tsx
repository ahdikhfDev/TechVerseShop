"use client";

import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function NewsletterForm({ source = "home" }: { source?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("loading");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal mendaftar.");
      setState("done");
      toast.success("Kamu masuk daftar. Sampai jumpa di inbox!");
    } catch (error) {
      setState("idle");
      toast.error(error instanceof Error ? error.message : "Gagal mendaftar.");
    }
  }

  if (state === "done") {
    return (
      <div className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-3 text-sm font-medium text-white">
        <Check className="size-4" /> Terima kasih, cek inbox kamu.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-lg items-center gap-2 rounded-full bg-white p-1.5">
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email kamu"
        className="h-9 min-w-0 flex-1 rounded-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-muted/70"
      />
      <button
        type="submit"
        disabled={state === "loading"}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[12.5px] font-semibold text-white transition hover:bg-brand disabled:opacity-60"
      >
        {state === "loading" ? <Loader2 className="size-3.5 animate-spin" /> : null}
        Berlangganan <ArrowRight className="size-3.5" />
      </button>
    </form>
  );
}
