import Link from "next/link";
import { ArrowUpRight, Instagram, Twitter, Youtube } from "lucide-react";
import { Brand } from "@/components/brand";

const columns = [
  {
    title: "Produk",
    links: [
      { label: "Semua produk", href: "/produk" },
      { label: "Template & UI kit", href: "/produk?kind=template" },
      { label: "Course", href: "/produk?kind=course" },
      { label: "Software", href: "/produk?kind=software" },
      { label: "Bundle", href: "/produk?kind=bundle" },
    ],
  },
  {
    title: "TechDwiKuntoro",
    links: [
      { label: "Tentang kami", href: "/tentang" },
      { label: "Bantuan & kontak", href: "/bantuan" },
      { label: "Koleksi kurasi", href: "/koleksi" },
      { label: "Cek lisensi", href: "/lisensi" },
    ],
  },
  {
    title: "Akun",
    links: [
      { label: "Masuk", href: "/masuk" },
      { label: "Buat akun", href: "/daftar" },
      { label: "Library saya", href: "/library" },
      { label: "Pesanan saya", href: "/akun" },
      { label: "All-Access", href: "/all-access" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Syarat & ketentuan", href: "/syarat" },
      { label: "Kebijakan privasi", href: "/privasi" },
      { label: "Kebijakan refund", href: "/refund" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-mist/60 print:hidden">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Brand />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
              Toko produk digital untuk desainer, developer, dan kreator Indonesia. Dibuat rapi,
              dikurasi manual, siap dipakai.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {[Instagram, Twitter, Youtube].map((Icon, index) => (
                <span
                  key={index}
                  className="grid size-9 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink/30 hover:text-ink"
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-1.5">
              {["QRIS", "GoPay", "OVO", "BCA VA", "Mandiri"].map((method) => (
                <span
                  key={method}
                  className="rounded-md border border-line bg-white px-2 py-1 text-[10px] font-semibold tracking-wide text-muted"
                >
                  {method}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Pembayaran aman diproses oleh Midtrans. File disimpan privat.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1 text-[13px] text-muted transition hover:text-ink"
                    >
                      {link.label}
                      <ArrowUpRight className="size-3 opacity-0 transition group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TechDwiKuntoro. Semua hak dilindungi.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Jakarta, Indonesia</span>
            <span className="hidden sm:inline">·</span>
            <span>Harga dalam IDR</span>
            <span className="hidden sm:inline">·</span>
            <span>Timezone Asia/Jakarta</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
