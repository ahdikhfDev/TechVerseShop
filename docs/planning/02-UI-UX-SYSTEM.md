# 02 — UI/UX System

## Design source

Referensi: screenshot `Best Laptop Accessories - Tech Gadgets.jpg` (TechDwiKuntoro). Tidak ada file Figma atau token resmi; nilai di bawah diambil dari sampel warna gambar dan pengamatan layout.

**Yang dipertahankan:** nama/logo TechDwiKuntoro, tagline, header dua baris, search besar, bar kategori pil, hero merah, kartu kategori bulat, grid produk, strip jaminan, kartu editorial, banner promo + newsletter, footer jaminan/sosial.

**Yang diadaptasi:** semua istilah pengiriman fisik diganti akses digital; kartu produk menampilkan kind/format dan jumlah Terjual; tombol "Shop Now" menjadi "Jelajahi Katalog" atau "Beli Sekarang".

## Design tokens

| Token | Value | Usage |
|---|---|---|
| `--red` | `#C60108` | Hero, CTA utama, aksen kategori |
| `--red-dark` | `#A00006` | Hover CTA, pressed |
| `--red-soft` | `#FDECEC` | Latar badge promo, highlight |
| `--ink` | `#101010` | Judul, teks utama |
| `--ink-2` | `#262626` | Teks sekunder gelap |
| `--muted` | `#6B6B70` | Deskripsi, metadata |
| `--paper` | `#FFFFFF` | Kartu, header, modal |
| `--bg` | `#F4F4F6` | Latar halaman |
| `--line` | `#E2E2E6` | Border, divider |
| `--success` | `#0F8A4B` | Pembayaran berhasil, akses aktif |
| `--warning` | `#B7791F` | Menunggu bayar, langganan hampir habis |
| `--danger` | `#C60108` | Refund, error |
| `--star` | `#F5A623` | Hanya untuk review asli (fase 2) |
| `--radius-sm` | `8px` | Input, badge |
| `--radius-md` | `12px` | Kartu produk, panel |
| `--radius-lg` | `20px` | Hero, banner |
| `--shadow-card` | `0 1px 2px rgba(16,16,16,.05), 0 10px 30px rgba(16,16,16,.06)` | Kartu terangkat |
| `--container` | `1280px` | Lebar maksimal konten |

Kontras: ink di atas putih 18.9:1; putih di atas red 6.4:1; muted di atas bg 4.9:1. Jangan memakai abu terang untuk teks di atas merah.

## Typography

| Role | Font | Size / line-height | Weight |
|---|---|---|---|
| Logo | Poppins | 24/28 | 700, tracking -0.02em |
| Hero H1 | Poppins | 56/60 desktop, 36/42 mobile | 700 |
| Section H2 | Poppins | 32/40 | 700 |
| Card title | Poppins | 16/24 | 600 |
| Body | Inter | 16/26 | 400 |
| Body small | Inter | 14/22 | 400 |
| Label/button | Inter | 14/20 | 600 |
| Price | Inter tabular-nums | 18/24 | 700 |

Font dimuat via `next/font` (Poppins 500/600/700, Inter 400/500/600). Fallback `system-ui`.

## Layout and sections (home)

1. **Utility bar** (36px, ink): "Akses instan · Update gratis · Dukungan 7 hari" di kiri; mata uang `IDR` dan bahasa `ID` di kanan.
2. **Header utama** (72px): logo TechVerse + tagline kecil "Discover. Shop. Upgrade."; search bar lebar dengan placeholder "Cari template, preset, course…"; ikon akun dan keranjang dengan badge jumlah.
3. **Navigasi utama**: Home, Baru, Terpopuler, Kategori, All-Access. Item aktif merah dengan underline.
4. **Bar kategori** (pil): Template, Preset, Ebook, Course, Software, Bundle, Sale. Ikon kecil di kiri; scroll horizontal di mobile.
5. **Hero** (merah, radius 20px): eyebrow "Discover. Shop. Upgrade."; H1 "Aset Digital untuk Karya Berikutnya" (variasi "Template, Preset & Software"); paragraf 2 baris; CTA merah "Jelajahi Katalog" + outline "Lihat All-Access"; 3 penanda: Akses Instan, Pembayaran Aman, Update Gratis; kolase visual produk (mockup template, layar course, ikon software) di kanan.
6. **Kartu kategori**: 5 kartu putih dengan ikon bulat merah dan panah; Template, Preset, Ebook, Course, Software.
7. **Trending Products**: judul + "Lihat semua"; grid 4 kolom desktop / 2 mobile; 8 produk; kartu berisi cover 4:3, badge (Baru/Bestseller), kind, judul, "Terjual 1.2k", harga, tombol keranjang.
8. **Strip jaminan** (4 item): Akses Instan, Pembayaran Aman, Update Seumur Hidup, Dukungan Responsif.
9. **Ideas for Your Next Project**: 5 kartu editorial (rasio 3:4) dengan overlay gelap, judul koleksi, jumlah item, panah.
10. **Promo + newsletter**: panel merah "Exclusive Deals for You" + CTA; panel abu "Dapatkan update produk & diskon" dengan input email + tombol merah.
11. **Footer** (ink): 4 kolom (Katalog, Bantuan, Perusahaan, Legal), logo + tagline, 4 badge jaminan, sosial, copyright.

## Required screens — publik

1. **Home** — semua section di atas; data dari banner, kategori, produk featured/trending, koleksi.
2. **Listing kategori** — judul, deskripsi, filter (kind, harga, terbaru/populer), grid, pagination/load more.
3. **Hasil pencarian** — query, jumlah hasil, filter, empty state dengan saran kategori.
4. **Detail produk** — galeri/preview, breadcrumb, judul, kind, "Terjual", harga + harga coret, CTA "Beli Sekarang" dan "Tambah ke Keranjang", info lisensi, "Yang kamu dapat" (file, format, ukuran), kompatibilitas, versi & update, preview gratis (gambar/video/watermark), FAQ, produk terkait.
5. **Course detail** — seperti produk + daftar modul/lesson, lesson preview gratis, durasi total, level.
6. **Koleksi editorial** — hero kecil, deskripsi, daftar produk.
7. **Keranjang** — drawer dan halaman; item, kupon, subtotal, CTA checkout.
8. **Checkout** — email, nama, telepon opsional, kupon, ringkasan, checkbox syarat + lisensi, tombol bayar.
9. **Pembayaran** — status menunggu, ringkasan, tombol buka Snap, instruksi, countdown 60 menit.
10. **Sukses** — status, daftar item, tombol unduh, kode order, info email, CTA library.
11. **Akses pesanan guest** — input nomor order + email, lalu lihat unduhan.
12. **Login / Register** — email + password, verifikasi email, link lupa password.
13. **Lupa/reset password** — form email, halaman token.
14. **Library** — tab Pembelian, Langganan, Lisensi; kartu produk dengan tombol unduh dan versi terbaru.
15. **Detail library** — daftar file, riwayat unduhan, versi, tombol unduh, catatan update.
16. **All-Access** — penjelasan benefit, dua kartu harga (bulanan/tahunan), daftar produk yang termasuk, FAQ, CTA.
17. **Kelola langganan** — status, periode aktif, tombol perpanjang, batalkan perpanjangan.
18. **Pengaturan akun** — nama, email, password, preferensi email.
19. **Verifikasi lisensi** — form produk + key, hasil valid/tidak, jumlah aktivasi.
20. **Kebijakan** — lisensi, refund, privasi, syarat.
21. **404 / 500 / 403**.

## Required screens — admin

1. **Login admin**.
2. **Dashboard** — pendapatan, order, AOV, produk terlaris, langganan aktif, aksi perlu ditindak.
3. **Produk** — tabel, filter status/kind, pencarian, aksi publish/arsip.
4. **Editor produk** — tab Info, Harga, File & Versi, Media, Course, SEO, Lisensi, Publikasi.
5. **File & versi** — upload presigned, daftar file, checksum, ukuran, rilis baru.
6. **Kategori & tag**.
7. **Koleksi & banner** — urutan, gambar, CTA.
8. **Kupon** — kode, tipe, nilai, batas, periode, scope.
9. **Pesanan** — tabel, filter status/tanggal, pencarian.
10. **Detail pesanan** — item, payment, entitlement, email log, refund, kirim ulang.
11. **Langganan** — daftar, status, periode, perpanjang manual, batalkan.
12. **Lisensi** — daftar key, aktivasi, revoke.
13. **Pelanggan** — daftar, riwayat, catatan, anonymize.
14. **Laporan** — penjualan per produk/kategori/hari, refund, langganan.
15. **Pengaturan** — toko, email, download limit, grant TTL, mata uang, teks lisensi.
16. **Audit log** dan **Email log**.

## Components

| Component | Where | Rules |
|---|---|---|
| `ProductCard` | Home, listing, koleksi | Cover 4:3, badge, kind, judul 2 baris, Terjual, harga; tombol keranjang 40px |
| `CategoryPill` | Header | Aktif merah, hover merah-soft, scroll horizontal mobile |
| `Hero` | Home | Teks kiri, visual kanan; CTA maksimal 2 |
| `Price` | Semua | `Rp149.000`, harga coret abu, diskon badge merah |
| `BuyBox` | Detail | Harga, lisensi, CTA utama, jaminan akses, sticky di mobile |
| `CartDrawer` | Semua | Item, kupon, subtotal, CTA; tutup Esc |
| `DownloadGrantCard` | Sukses, library | Nama file, ukuran, versi, tombol unduh, sisa unduhan |
| `LicenseBox` | Sukses, library | Key monospace, tombol salin, status aktivasi |
| `LessonList` | Course | Nomor, judul, durasi, lock/preview, progress |
| `StatusBadge` | Admin/customer | Enum → label Indonesia + warna |
| `EmptyState` | Listing/library | Ikon, penjelasan, CTA relevan |

## Empty, loading, and error states

| Screen | Empty | Loading | Error |
|---|---|---|---|
| Home | Section disembunyikan jika kosong, bukan kotak kosong | Skeleton hero + 8 kartu | Banner "Gagal memuat katalog" + retry |
| Listing | "Belum ada produk di kategori ini." + lihat semua | Skeleton 8 kartu | Retry, filter tetap |
| Search | "Tidak menemukan X." + saran kategori/populer | Skeleton | Retry |
| Detail | — | Skeleton galeri + buy box | 404 produk / retry |
| Cart | "Keranjang kosong." + CTA katalog | Baris skeleton | Retry |
| Checkout | — | Tombol "Membuat pesanan…" | Error per field + kode order jika sudah dibuat |
| Payment | — | Status "Menunggu pembayaran" | "Pembayaran gagal dibuat" + coba lagi + hubungi support |
| Library | "Belum ada pembelian." + CTA | Skeleton kartu | Retry |
| Admin table | "Belum ada data." + CTA buat | Skeleton baris | Banner retry |

## Responsive behavior

- Container 1280px, padding 24px desktop / 16px mobile.
- Grid produk: 4 kolom ≥1280, 3 kolom ≥1024, 2 kolom ≥640, 1 kolom <640 (card tetap 2 kolom di 480–640 bila memungkinkan).
- Hero: 2 kolom desktop, 1 kolom mobile; visual di bawah teks; H1 maksimal 3 baris.
- Header: search turun ke baris kedua di mobile; kategori jadi scroll horizontal.
- Cart drawer full-screen di mobile.
- Admin sidebar 240px; drawer <1024px.
- Tabel admin horizontal scroll dengan kolom kunci sticky.

## Accessibility and motion

- Semua elemen bisa diakses keyboard; focus ring 2px `--red` offset 2px.
- `aria-label` pada ikon (keranjang, akun, wishlist), tombol ikon minimal 44×44.
- Gambar produk punya alt dari judul; preview dekoratif `alt=""`.
- Status tidak hanya warna; selalu ada teks.
- Modal/drawer: focus trap, Esc menutup, fokus kembali.
- Form: label eksplisit, error `aria-describedby`, `aria-invalid`.
- Harga memakai `tabular-nums`; tanggal `8 Des 2026`.
- `prefers-reduced-motion`: transisi opacity 120ms saja, tanpa parallax.
- Video preview tidak autoplay dengan suara.

## Copy style

- Bahasa Indonesia, sapaan "kamu", tanpa istilah teknis yang tidak perlu.
- CTA: "Beli Sekarang", "Tambah ke Keranjang", "Unduh", "Perpanjang All-Access".
- Jangan memakai "gratis" untuk produk berbayar; "preview gratis" harus benar-benar bisa diakses tanpa bayar.
- Klaim jaminan harus sesuai kebijakan: "Akses instan", "Update gratis selama produk aktif", "Pembayaran aman via Midtrans".
