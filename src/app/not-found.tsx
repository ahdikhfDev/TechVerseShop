import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-mist px-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>
        <p className="font-display text-[88px] font-bold leading-none tracking-[-0.06em] text-brand">
          404
        </p>
        <h1 className="mt-3 text-2xl font-bold">Halaman ini tidak ada.</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Mungkin tautannya salah, atau produk yang kamu cari sudah tidak tersedia.
        </p>
        <div className="mt-7 flex items-center justify-center gap-2">
          <Button asChild>
            <Link href="/">
              <Home /> Ke beranda
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/produk">
              <Compass /> Jelajahi katalog
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
