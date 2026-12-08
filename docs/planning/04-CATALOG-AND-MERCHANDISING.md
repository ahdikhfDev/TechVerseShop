# 04 — Catalog & Merchandising

## Goal

Katalog harus mudah dijelajah, jujur soal isi produk, dan cukup informatif sebelum membeli. Tidak ada stok fisik, ongkir, atau varian warna; yang menentukan adalah jenis aset, format file, lisensi, dan apakah produk termasuk langganan.

## Product kinds

| Kind | Wajib punya | Opsional | File contoh |
|---|---|---|---|
| `template` | minimal 1 file | preview gambar, versi | `.fig`, `.zip`, `.html`, `.psd` |
| `preset` | minimal 1 file | preview audio/gambar | `.xmp`, `.cube`, `.otf`, `.blend` |
| `ebook` | minimal 1 file | sampul, preview halaman | `.pdf`, `.epub` |
| `course` | minimal 1 lesson | lampiran, video | video URL + `.pdf` |
| `software` | minimal 1 file + `licenseRequired` | changelog, dokumentasi | `.zip`, `.exe`, `.dmg`, `.js` |
| `bundle` | minimal 2 produk included | cover | tidak ada file sendiri |

Aturan:

- Satu produk hanya punya satu kind; campuran file dalam satu produk diperbolehkan selama kind utama jelas.
- `bundle` tidak memiliki file; aksesnya menurunkan entitlement dari produk included.
- `course` boleh punya file lampiran dan modul; lesson bisa berupa video URL atau teks.
- Produk `software` default **tidak** included dalam langganan; admin dapat mengaktifkan per produk.

## Category, tag, collection

- **Kategori** (wajib): Template, Preset, Ebook, Course, Software, Bundle. Satu produk punya satu kategori utama; tampil di bar pil header.
- **Tag** (opsional): `figma`, `notion`, `lightroom`, `react`, `beginner`, `dark-mode`. Maksimal 8 per produk; dipakai untuk filter dan related products.
- **Koleksi** (editorial): kurasi manual untuk section "Ideas for Your Next Project", landing musiman, atau "Starter Pack". Satu produk bisa masuk banyak koleksi. Koleksi punya cover, judul, slug, deskripsi, dan urutan.
- **Banner**: hero slide dengan eyebrow, judul, subjudul, CTA label/URL, gambar, warna latar, urutan, aktif/tidak. Maksimal 3 aktif.

## Product detail content

Urutan yang harus tampil:

1. Breadcrumb (Home / Kategori / Produk).
2. Galeri: cover + maksimal 5 gambar/video preview, thumbnail, tombol fullscreen.
3. Judul, kind, badge (`Baru`, `Bestseller`, `Diskon`), jumlah Terjual.
4. Harga, harga coret, persentase diskon; catatan "Termasuk update versi" bila berlaku.
5. CTA `Beli Sekarang` (langsung checkout) dan `Tambah ke Keranjang`; tombol preview gratis jika ada.
6. Info singkat: format file, ukuran total, kompatibilitas, bahasa, level (course).
7. "Yang kamu dapat": daftar file/lesson, lisensi, update, dukungan.
8. Deskripsi panjang (rich text yang sudah disanitasi).
9. Untuk course: daftar modul + lesson, durasi, preview lesson.
10. Lisensi: teks standar + apa yang boleh/tidak.
11. Versi & changelog (rilis terbaru, tanggal).
12. FAQ produk (maksimal 6).
13. Produk terkait (kategori/tag sama, maksimal 4).

Aturan konten:

- Preview publik harus bisa diakses tanpa login dan tanpa membayar; jangan menaruh file utama di preview.
- Jangan mengklaim "update seumur hidup" jika produk bisa diarsipkan; gunakan "update selama produk aktif".
- Jumlah Terjual dihitung dari order `fulfilled` (bukan view atau cart).
- Rating bintang tidak ditampilkan di MVP karena belum ada review asli.

## Pricing

- Harga disimpan per currency di `ProductPrice`; MVP hanya `IDR`.
- Harga integer rupiah; tidak ada desimal.
- `compareAtPrice` opsional; harus > harga jual; badge diskon dihitung otomatis.
- Kupon diterapkan di checkout, bukan mengubah harga produk.
- Harga produk yang masuk langganan tetap ditampilkan; ada label "Termasuk All-Access".
- Bundle: harga sendiri, tidak otomatis jumlah harga item; admin menetapkan diskon bundle.
- Tidak ada dynamic pricing, flash sale countdown, atau harga per pelanggan di MVP.

## Search, filter, sort

**Search:** judul, deskripsi singkat, tag, nama kategori. PostgreSQL `pg_trgm` + `ILIKE`; minimal 2 karakter; maksimal 20 hasil per halaman. Query disanitasi; tidak ada raw SQL interpolation.

**Filter listing:** kind, kategori, tag, rentang harga, `includedInSubscription`, status diskon.

**Sort:** Terpopuler (salesCount desc), Terbaru (publishedAt desc), Harga terendah/tertinggi, Nama A–Z.

**Aturan:** filter dan sort disimpan di query string agar bisa dibagikan; hasil kosong menampilkan saran kategori, bukan halaman error.

## Merchandising rules (home)

1. Hero: banner aktif urutan 1–3; autoplay 6 detik, pause on hover/focus, bisa dimatikan.
2. Trending: 8 produk dengan `salesCount` tertinggi 30 hari terakhir, fallback ke `featured`.
3. Category tiles: 5 kategori dengan minimal 1 produk publish.
4. Editorial: 5 koleksi aktif dengan cover; urutan admin.
5. Promo: banner statis dari setting, bukan countdown palsu.
6. Newsletter: simpan email ke `NewsletterSubscriber`; double opt-in sederhana (email konfirmasi) atau cukup single opt-in dengan disclaimer. MVP: single opt-in + link unsubscribe di setiap email.
7. Trust strip: hanya klaim yang benar (akses instan, pembayaran Midtrans, update, dukungan email).

## Media and preview

- Cover rasio 4:3, minimal 1200×900, maksimal 3MB; gallery 16:9 atau 4:3.
- Video preview maksimal 60 detik, URL YouTube/Vimeo atau file MP4 < 20MB di R2.
- Semua media disimpan di R2; thumbnail boleh publik, file produk tidak.
- Gambar dioptimalkan Next/Image; placeholder blur saat loading.
- Alt text wajib untuk cover; galeri dekoratif boleh `alt=""`.

## SEO

- Setiap produk punya `seoTitle`, `seoDescription`, canonical `/produk/<slug>`.
- Structured data `Product` + `Offer` (price, currency, availability `InStock` untuk digital) tanpa rating fiktif.
- Sitemap produk/kategori/koleksi; robots mengecualikan `/admin`, `/library`, `/download`.
- Open Graph image dari cover.
- URL slug unik, huruf kecil, tanda hubung; redirect 301 jika slug berubah (simpan `previousSlug`).

## Bundles

- `BundleItem` menghubungkan bundle ke produk included.
- Membeli bundle membuat entitlement untuk bundle **dan** setiap produk included (agar library menampilkan item individual).
- Jika salah satu produk bundle diarsipkan, entitlement lama tetap valid; pembelian bundle baru ditolak sampai admin memperbaiki komposisi.
- Bundle tidak bisa memasukkan bundle lain (satu level).

## Subscription inclusion

- Setiap produk punya `includedInSubscription` (default true untuk template/preset/ebook/course; false untuk software).
- Produk bisa dikecualikan meski kategorinya umum.
- Halaman All-Access menampilkan daftar produk yang termasuk, dihitung real-time.
- Jika admin mengubah inclusion, berlaku langsung untuk langganan aktif; perubahan dicatat di audit log.

## Content moderation / quality

- Admin wajib mengisi minimal: judul, deskripsi 80 karakter, cover, 1 file (atau 1 lesson), lisensi, dan kategori sebelum publish.
- Validator menolak publish jika file belum di-scan ukuran/checksum atau cover bukan https.
- Produk dengan laporan pelanggan (file rusak) bisa ditandai `needs_review` dan disembunyikan sementara; bukan fitur MVP, cukup admin manual.
