import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Heart, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getStorefrontStats } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tentang TechVerse",
  description: "TechVerse adalah toko produk digital terkurasi untuk kreator Indonesia.",
};

export default async function AboutPage() {
  const stats = await getStorefrontStats();

  return (
    <div className="container-page py-9">
      <div className="mx-auto max-w-4xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Tentang</p>
        <h1 className="balance mt-2 font-display text-[36px] font-bold leading-[1.05] tracking-tight md:text-[48px]">
          Produk digital yang benar-benar siap dipakai.
        </h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted">
          TechVerse lahir dari hal sederhana: terlalu banyak aset digital dijual tanpa contoh jelas,
          tanpa update, dan tanpa dukungan. Kami ingin toko yang lebih rapi — kurasi manual, file
          aman, dan akses yang tidak bikin frustrasi.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { value: `${stats.products}+`, label: "Produk terkurasi" },
            { value: `${stats.customers}+`, label: "Kreator bergabung" },
            { value: `${stats.orders}+`, label: "Pesanan diproses" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-line bg-white p-5">
              <p className="font-display text-[28px] font-bold">{item.value}</p>
              <p className="text-[12px] text-muted">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: "Kurasi, bukan katalog acak",
              text: "Setiap produk ditinjau deskripsi, file, dan kegunaannya. Kami menolak produk yang tidak bisa kami jelaskan dengan jujur.",
            },
            {
              icon: ShieldCheck,
              title: "Aman secara desain",
              text: "File privat, tautan bertanda tangan, batas unduhan, dan audit log. Akses dicabut otomatis saat refund penuh.",
            },
            {
              icon: Heart,
              title: "Untuk kreator Indonesia",
              text: "Bahasa Indonesia, harga Rupiah, pembayaran lokal, dan support manusia di zona waktu yang sama.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-white p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <item.icon className="size-5" />
              </span>
              <h2 className="mt-3 text-[15px] font-bold">{item.title}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-[1.4rem] bg-ink p-7 text-white md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-lg">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
                <Users className="size-3.5" /> Bergabung
              </p>
              <h2 className="mt-2 text-[26px] font-bold leading-tight">
                Mulai dari satu produk, atau buka semuanya.
              </h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">
                Katalog terus bertambah. Kalau kamu sering eksplorasi, All-Access lebih hemat.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="white">
                <Link href="/produk">
                  Jelajahi katalog <ArrowRight />
                </Link>
              </Button>
              <Button asChild className="border border-white/25 bg-transparent text-white hover:bg-white/10">
                <Link href="/all-access">All-Access</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-muted">
          <span>Jakarta, Indonesia</span>
          <span>·</span>
          <a href="mailto:support@techverse.local" className="font-semibold text-ink hover:text-brand">
            support@techverse.local
          </a>
          <span>·</span>
          <Link href="/bantuan" className="font-semibold text-ink hover:text-brand">Bantuan</Link>
        </div>
      </div>
    </div>
  );
}
