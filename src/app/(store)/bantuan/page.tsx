import Link from "next/link";
import type { Metadata } from "next";
import { Clock3, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/store/contact-form";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Bantuan & kontak",
  description: "Hubungi support TechVerse untuk pertanyaan produk, lisensi, atau pesanan.",
};

const faqs = [
  {
    q: "Saya belum menerima email pesanan.",
    a: "Cek folder spam dan Promotions. Semua email dikirim dari domain TechVerse. Kamu juga bisa membuka detail pesanan lewat nomor pesanan dan email pembeli.",
  },
  {
    q: "Tautan unduhan saya kedaluwarsa.",
    a: "Buka Library, pilih produk, lalu tekan Unduh. Sistem membuat tautan baru yang berlaku singkat. Setiap tautan punya batas unduhan.",
  },
  {
    q: "Bagaimana cara reset aktivasi lisensi?",
    a: "Hubungi support dengan license key dan ID perangkat lama. Reset dilakukan manual setelah verifikasi kepemilikan.",
  },
  {
    q: "Bisa minta invoice atas nama perusahaan?",
    a: "Bisa. Kirim nama perusahaan, NPWP, dan nomor pesanan. Invoice akan diterbitkan ulang sesuai data tersebut.",
  },
  {
    q: "Apakah bisa refund?",
    a: "Produk digital yang sudah diunduh umumnya tidak dapat direfund. Jika file bermasalah atau tidak sesuai deskripsi, hubungi kami dengan nomor pesanan.",
  },
];

export default async function HelpPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; product?: string }>;
}) {
  const { order, product } = await searchParams;
  const user = await getCurrentUser();

  return (
    <div className="container-page py-9">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Bantuan</p>
          <h1 className="mt-2 max-w-lg font-display text-[34px] font-bold leading-tight tracking-tight md:text-[40px]">
            Ada yang bisa kami bantu?
          </h1>
          <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-muted">
            Pertanyaan produk, lisensi, atau pesanan — tim support manusia kami siap membantu pada
            hari kerja.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { icon: Mail, title: "Email", text: "support@techverse.local", note: "Balasan 1×24 jam kerja" },
              { icon: Clock3, title: "Jam operasional", text: "Senin–Jumat, 09.00–17.00 WIB", note: "Tutup hari libur nasional" },
              { icon: MessageCircle, title: "WhatsApp", text: "0812-0000-0000 (demo)", note: "Khusus kendala akses" },
              { icon: ShieldCheck, title: "Keamanan", text: "Jangan kirim password", note: "Kami tidak pernah memintanya" },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-white p-4">
                <item.icon className="size-4 text-brand" />
                <p className="mt-2 text-[11px] font-semibold text-muted">{item.title}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold">{item.text}</p>
                <p className="mt-0.5 text-[10.5px] text-muted">{item.note}</p>
              </div>
            ))}
          </div>

          <div className="mt-7">
            <h2 className="text-lg font-bold">Pertanyaan yang sering muncul</h2>
            <div className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
              {faqs.map((faq) => (
                <details key={faq.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[11.5px] text-muted">
            Cek status pesanan langsung di{" "}
            <Link href="/akun" className="font-semibold text-ink underline">halaman akun</Link> atau
            buka tautan di email pesanan.
          </p>
        </div>

        <div className="lg:sticky lg:top-32">
          <ContactForm
            initialName={user?.name ?? ""}
            initialEmail={user?.email ?? ""}
            initialOrder={order ?? ""}
            initialProduct={product ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
