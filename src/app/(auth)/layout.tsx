import Link from "next/link";
import { ArrowLeft, BadgeCheck, FileLock2, Zap } from "lucide-react";
import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-white lg:grid lg:grid-cols-[1fr_0.92fr]">
      <div className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Brand />
          <Link
            href="/"
            className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Kembali ke toko
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
        <p className="text-[11px] text-muted">
          © {new Date().getFullYear()} TechVerse · support@techverse.local
        </p>
      </div>

      <div className="relative hidden overflow-hidden bg-ink p-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:52px_52px]" />
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand/50 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-semibold">
            <Zap className="size-3.5 text-lime" /> Akun TechVerse
          </span>
          <h2 className="balance mt-6 max-w-[15ch] font-display text-[42px] font-bold leading-[1.02] tracking-[-0.04em]">
            Beli sekali. Akses di mana saja.
          </h2>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-white/60">
            Library, lisensi, dan riwayat pesanan tersimpan rapi. Unduhan bisa dibuat ulang kapan
            saja tanpa perlu simpan email lama.
          </p>
        </div>

        <div className="relative mt-10 space-y-3">
          {[
            { icon: Zap, title: "Akses instan", text: "File aktif otomatis setelah pembayaran." },
            { icon: FileLock2, title: "Unduhan privat", text: "Tautan bertanda tangan, bukan URL publik." },
            { icon: BadgeCheck, title: "Lisensi jelas", text: "Aktivasi perangkat dan verifikasi mandiri." },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-lime">
                <item.icon className="size-4.5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold">{item.title}</p>
                <p className="mt-0.5 text-[11.5px] text-white/55">{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative mt-10 flex items-end gap-3">
          { }
          <img src="/covers/aurora-ui-kit.svg" alt="" className="w-36 rotate-[-4deg] rounded-xl border-2 border-white/20" />
          { }
          <img src="/covers/icon-forge.svg" alt="" className="w-32 rotate-[4deg] rounded-xl border-2 border-white/20" />
          { }
          <img src="/covers/notion-founder-os.svg" alt="" className="w-28 rotate-[-2deg] rounded-xl border-2 border-white/20" />
        </div>
      </div>
    </div>
  );
}
