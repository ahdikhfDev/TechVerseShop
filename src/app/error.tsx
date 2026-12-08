"use client";

import { useEffect } from "react";
import { RotateCcw, Home } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[70dvh] place-items-center px-4">
      <div className="max-w-md text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Ada gangguan</p>
        <h1 className="mt-3 text-2xl font-bold">Halaman gagal dimuat.</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Coba muat ulang. Kalau masih bermasalah, hubungi support dengan kode{" "}
          <code className="rounded bg-mist px-1.5 py-0.5 text-[11px]">{error.digest ?? "unknown"}</code>.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button onClick={reset}>
            <RotateCcw /> Coba lagi
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <Home /> Beranda
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
