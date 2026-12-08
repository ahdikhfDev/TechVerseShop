# 00 — Project Overview

## Product vision

TechVerse adalah toko digital untuk kreator dan developer: satu tempat untuk membeli template, preset, ebook, course, dan software tanpa menunggu pengiriman. Setelah membayar, aset langsung bisa diunduh, tersimpan di library, dan dapat diperbarui saat versi baru dirilis. Langganan all-access memberi akses ke katalog berbayar selama periode aktif.

## Product principles

1. **Bayar, akses, selesai.** Tidak ada langkah verifikasi manual untuk produk digital; akses terbit otomatis setelah pembayaran valid.
2. **Akses adalah entitas, bukan tebakan.** Setiap unduhan dicek ke entitlement/order/langganan yang tersimpan, bukan ke status di browser.
3. **File tidak pernah publik.** Bucket private, URL bertanda tangan berumur pendek, token unduh acak.
4. **Satu produk, satu lisensi jelas.** Pembeli tahu apa yang boleh dan tidak boleh dilakukan sebelum membayar.
5. **Penemuan semudah checkout.** Katalog, kategori, koleksi editorial, dan pencarian harus mengantar ke produk dalam ≤ 3 klik.
6. **Tampilan referensi dipertahankan.** Merah, hitam, putih, kartu besar, dan hierarki TechVerse; hanya isi produk yang diadaptasi ke digital.
7. **Operator kecil, sistem jujur.** Satu admin harus bisa mengunggah produk, memproses refund, dan melihat angka tanpa membuka database.
8. **Tidak menjual data atau janji palsu.** Tidak ada rating rekaan, "terjual 10rb" fiktif, atau countdown palsu.

## User groups

| Group | Needs | Technical comfort |
|---|---|---|
| Kreator / desainer | Template, UI kit, preset; preview jelas; unduh cepat | Menengah |
| Developer / freelancer | Plugin, kode, lisensi; update versi; verifikasi lisensi | Tinggi |
| Pemilik bisnis kecil | Template presentasi/site, ebook, course; faktur sederhana | Rendah–menengah |
| Pembelajar | Course/video, akses berulang, progress | Rendah |
| Admin / operator | Upload, harga, kupon, pesanan, refund, laporan | Menengah |
| Support | Cek pesanan, kirim ulang email, bantu unduhan | Rendah |

## Core journeys

**Pembelian satuan:**
`Landing → kategori/pencarian → halaman produk → tambah ke keranjang → checkout (email/nama) → bayar Midtrans → halaman sukses → unduh / terima email → library`

**Langganan:**
`Halaman All-Access → pilih bulanan/tahunan → checkout (wajib akun) → bayar → subscription active → library menampilkan semua produk yang termasuk → reminder H-3 → perpanjang`

**Software berlisensi:**
`Beli produk software → terima license key + file → pasang di aplikasi pelanggan → aplikasi memanggil endpoint verifikasi → aktivasi tercatat`

**Operator:**
`Login admin → produk baru → upload file + preview → atur harga/kategori → publish → pesanan masuk → refund/retry email → laporan`

## Catalog model

| Kind | Isi | Contoh |
|---|---|---|
| `template` | File desain/kode siap pakai | Template website, dashboard, slide, Notion |
| `preset` | File konfigurasi aset | Lightroom preset, LUT, font, model 3D, SFX |
| `ebook` | Dokumen PDF/EPUB + lampiran | Panduan, workbook |
| `course` | Modul + lesson video/teks + lampiran | Kelas rekaman, mini-course |
| `software` | File aplikasi/plugin + license key | Plugin, script, CLI, app |
| `bundle` | Kumpulan produk yang dijual satu harga | "Starter pack" 5 template |

## Scope boundaries

**In scope (MVP):**

- Katalog dengan kategori, tag, koleksi, pencarian, filter harga/kind.
- Halaman produk dengan galeri, preview, format file, isi paket, versi, FAQ, lisensi.
- Keranjang, kupon, checkout guest/akun, Midtrans.
- Entitlement otomatis, download grant, batas unduhan, library, unduh ulang.
- Langganan all-access prepaid bulanan/tahunan + reminder perpanjangan.
- License key untuk produk software + endpoint verifikasi.
- Course sederhana: daftar lesson, video eksternal, progress.
- Admin: produk, file/versi, media, kategori, koleksi, banner, kupon, pesanan, refund, langganan, lisensi, customer, laporan, setting, audit.
- Email transaksional: receipt, download, verifikasi, reset password, reminder langganan, refund.

**Out of scope (MVP):**

- Marketplace/multi-vendor dan payout.
- Auto-charge kartu, dunning, dan proration.
- Review publik, wishlist, afiliasi, loyalty.
- Multi-currency checkout, multi-bahasa.
- DRM, watermark PDF otomatis, video DRM/transcoding.
- Aplikasi native, offline mode.
- Pajak otomatis dan faktur pajak formal.
- Stok fisik, ongkir, return merchandise.

## Success measures

Target awal, ukur setelah 4 minggu:

- Checkout completion ≥ 60% dari cart yang membuka halaman pembayaran.
- Waktu dari pembayaran valid ke email terkirim < 60 detik (p95).
- Unduhan gagal karena masalah teknis < 1%.
- Refund < 3% dari transaksi.
- Langganan diperpanjang ≥ 40% (bulan pertama ke bulan kedua).
- Admin dapat menerbitkan produk baru < 15 menit tanpa bantuan developer.
