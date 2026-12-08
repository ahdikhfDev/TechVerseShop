import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, KeyRound, ShieldCheck } from "lucide-react";
import { LicenseForm } from "@/components/store/license-form";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Cek lisensi",
  description: "Verifikasi license key produk software TechVerse dan catat aktivasi perangkat.",
};

export default async function LicensePage() {
  const products = await prisma.product.findMany({
    where: { licenseRequired: true, status: "published" },
    select: { slug: true, title: true },
    orderBy: { title: "asc" },
  });

  return (
    <div className="container-page py-9">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Lisensi</p>
          <h1 className="mt-2 max-w-xl font-display text-[34px] font-bold leading-tight tracking-tight md:text-[42px]">
            Cek dan aktivasi lisensi software.
          </h1>
          <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-muted">
            Setiap produk software punya license key dengan batas aktivasi. Verifikasi di sini untuk
            mencatat perangkat baru atau memastikan lisensi masih berlaku.
          </p>

          <div className="mt-6 space-y-3">
            {[
              {
                icon: KeyRound,
                title: "Satu key, beberapa perangkat",
                text: "Batas aktivasi berbeda per produk (umumnya 3). Melihat dari perangkat yang sama tidak menambah kuota.",
              },
              {
                icon: ShieldCheck,
                title: "Verifikasi tanpa membocorkan key",
                text: "Kami hanya menyimpan hash license key dan ID aktivasi. Key asli tetap bisa kamu lihat di library.",
              },
              {
                icon: BadgeCheck,
                title: "Lisensi tetap setelah berhenti langganan",
                text: "Lisensi yang diterbitkan saat All-Access aktif tidak dicabut ketika langganan berakhir.",
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 rounded-xl border border-line bg-white p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mist text-brand">
                  <item.icon className="size-4" />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-[11.5px] text-muted">
            Key kamu ada di{" "}
            <Link href="/library" className="font-semibold text-ink underline">library</Link>{" "}
            atau email pembelian. Butuh bantuan?{" "}
            <Link href="/bantuan" className="font-semibold text-brand hover:underline">Hubungi support</Link>.
          </p>
        </div>

        <div className="lg:sticky lg:top-32">
          {products.length > 0 ? (
            <LicenseForm products={products} />
          ) : (
            <div className="rounded-2xl border border-line bg-white p-6 text-[13px] text-muted">
              Belum ada produk berlisensi yang aktif.
            </div>
          )}
          <div className="mt-3 rounded-xl border border-line bg-mist/50 p-4 font-mono text-[10.5px] text-muted">
            Demo: TV-DEMO-01KM-4QXR-8T1A · produk nextjs-saas-starter · instance demo-macbook
          </div>
        </div>
      </div>
    </div>
  );
}
