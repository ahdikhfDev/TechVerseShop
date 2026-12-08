# TechVerse — Product & Engineering Brief

**Status:** Planning baseline
**Product:** TechVerse (nama dari referensi; boleh diganti sebelum implementasi)
**Primary goal:** Toko digital yang menjual template, preset, ebook, course, dan software dengan pembelian satuan maupun langganan all-access; pelanggan membayar via Midtrans, langsung mendapat akses unduhan aman, dan mengelola pembelian serta lisensi dari satu library.

## Source of truth and design constraints

**Referensi desain:** `Best Laptop Accessories - Tech Gadgets.jpg` (screenshot toko TechVerse). Yang harus dipertahankan:

- Nama dan logo **TechVerse**, tagline **"Discover. Shop. Upgrade."**
- Header: logo + tagline kecil, search bar besar, ikon akun/keranjang, navigasi utama, bar kategori berbentuk pil.
- Hero merah dengan judul besar, dua CTA (merah solid + outline), deretan produk, dan penanda layanan.
- Baris kategori dengan ikon bulat, grid "Trending Products", strip jaminan 4 item, deretan kartu editorial, banner promo + newsletter, footer dengan jaminan dan sosial.
- Merah sebagai aksen utama, hitam untuk teks/judul, putih untuk kartu, abu terang untuk latar.
- Sudut kartu membulat, foto produk besar, tipografi sans-serif tebal.

**Adaptasi wajib:** referensi menjual gadget fisik; produk ini digital. Ganti istilah "shipping" menjadi "instant access", "flagship store" menjadi "asset library", dan kartu produk menampilkan format file serta "Terjual" (bukan rating palsu). Tata letak, warna, dan hierarki visual dipertahankan.

Nilai warna diambil dari sampel screenshot: `#C60108` (merah hero), `#101010` (tinta), `#F4F4F6` (latar abu), `#E2E2E6` (garis). Font referensi tidak dapat dipastikan dari gambar; dipilih **Poppins** untuk judul dan **Inter** untuk body, keduanya mendekati bentuk geometris di referensi dan tersedia gratis.

## Non-negotiable technical decisions

| Area | Decision |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 4 + shadcn/ui, token dari `02` |
| Database | PostgreSQL 16 + Prisma 6 |
| Auth | Session cookie sendiri (Argon2id); role `admin`, `support`, `customer` |
| Pembayaran | Midtrans Snap (IDR), webhook terverifikasi |
| Langganan | All-access **prepaid pass** bulanan/tahunan; perpanjangan manual di v1 (auto-charge fase 2) |
| File | Cloudflare R2 private bucket + presigned URL; tidak ada URL publik permanen |
| Email | Adapter Resend (utama) atau SMTP; template transaksional |
| Job | Tabel `Job` di PostgreSQL + worker in-process (`node-cron`) |
| Search | PostgreSQL `pg_trgm` + `ILIKE`; tanpa Elasticsearch |
| Hosting | Satu VPS, Caddy, systemd, PostgreSQL lokal, R2 untuk file |
| Bahasa | UI Bahasa Indonesia; kode, enum, endpoint English |

**Do not add for MVP:**

- Marketplace multi-vendor, komisi, payout penjual.
- Auto-charge kartu tersimpan / Midtrans recurring (fase 2).
- Aplikasi mobile native, PWA offline, atau desktop app.
- Redis, Kafka, Elasticsearch, Kubernetes, microservices.
- Multi-warehouse, ongkir, stok fisik, atau manajemen inventaris.
- DRM kuat, video transcoding, atau live streaming.
- Program afiliasi, loyalty poin, atau wishlist publik.
- Review/rating publik (fase 2; MVP memakai jumlah Terjual).
- Pajak otomatis, invoice pajak formal, atau multi-currency checkout.

## Assumptions

1. **Model:** satu toko, satu operator, katalog 50–300 produk, tanpa vendor lain.
2. **Jenis produk:** template/UI kit, preset/font/3D/audio, ebook, course/video, software/plugin, dan bundle.
3. **Pembelian:** satu lisensi standar per produk; boleh dipakai untuk proyek pribadi maupun komersial, tetapi aset tidak boleh dijual ulang/diredistribusi sebagai aset. Lisensi berjenjang ditunda.
4. **Langganan:** All-Access bulanan dan tahunan, akses ke produk yang ditandai `includedInSubscription`; software berlisensi dan course premium dapat dikecualikan oleh admin.
5. **Perpanjangan:** pelanggan menerima reminder H-3 dan memperpanjang dengan membayar invoice baru. Tidak ada auto-charge di v1.
6. **Checkout:** guest boleh membeli; akun diperlukan untuk library permanen dan langganan.
7. **Mata uang:** IDR untuk checkout; schema harga mendukung multi-currency, checkout non-IDR ditolak di v1.
8. **Pajak:** harga dianggap final (tax-inclusive); tidak ada baris pajak terpisah. Kewajiban PPN dibahas dengan akuntan sebelum go-live.
9. **Refund:** produk digital yang sudah diunduh umumnya tidak dapat dikembalikan; refund diberikan untuk file rusak, duplikat, atau kebijakan admin. Detail di `06`.
10. **Course:** video memakai URL eksternal (YouTube unlisted/Vimeo), tanpa transcoding; progress belajar sederhana disimpan.
11. **File:** maksimal 500MB per file di MVP; file lebih besar ditunda ke fase 2.
12. **Review & wishlist:** fase 2. Kartu produk menampilkan jumlah Terjual dan badge, bukan rating rekaan.
13. **Bahasa dokumen:** Bahasa Indonesia, istilah teknis Inggris.
14. **Lokasi:** `C:\Users\ahdik\OneDrive\Documents\Coding\techverse-planning`.

## Open questions

1. **Nama final & domain.** Rekomendasi: pakai TechVerse dari referensi; beli domain sebelum fase 6.
2. **Badan usaha & PPN.** Apakah penjualan digital dikenai PPN dan siapa yang memungut? Perlu keputusan akuntan; jangan mengarang aturan pajak.
3. **Harga langganan & produk mana yang dikecualikan.** Contoh di seed hanya ilustrasi.
4. **Kebijakan refund final.** Rekomendasi: refund hanya untuk file rusak/duplikat, maksimal 7 hari, belum diunduh lebih dari 1×; sisanya kebijakan admin.
5. **Email sender.** Domain pengirim (`hello@...`) dan penyedia (Resend/Brevo) harus aktif sebelum fase 4.
6. **Course:** perlu sertifikat/quiz atau cukup video + progress? MVP: tanpa sertifikat.
7. **Auto-renew:** apakah fase 2 memakai Midtrans recurring (kartu) atau tetap prepaid pass? Rekomendasi: tetap prepaid sampai ada data pelanggan kartu.

## How to use these documents

Baca berurutan. `17-ACCEPTANCE-CRITERIA.md` adalah daftar selesai. Jika ada konflik antar-dokumen: berhenti, catat, dan selesaikan sebelum mengubah arah. Jangan menambah layanan yang dilarang tanpa persetujuan user.

## MVP definition

Pelanggan dapat:

1. Menjelajah katalog, kategori, koleksi, pencarian, dan halaman produk dengan preview.
2. Menambahkan produk ke keranjang dan checkout sebagai guest atau akun.
3. Membayar dengan Midtrans Snap (QRIS/VA/e-wallet/kartu).
4. Menerima akses unduhan langsung di halaman sukses dan email, dengan batas unduhan.
5. Membuat akun, melihat library, mengunduh ulang, dan melihat invoice/pesanan.
6. Membeli langganan all-access bulanan/tahunan dan mengakses produk yang termasuk selama periode aktif.
7. Memverifikasi lisensi software melalui endpoint publik (untuk plugin/aplikasi mereka).

Admin dapat:

8. Membuat produk, mengunggah file dan versi baru, mengatur preview, harga, kategori, dan status publish.
9. Melihat pesanan, memproses refund, mengirim ulang email, mengelola langganan dan lisensi.
10. Mengatur kupon, koleksi, banner hero, dan laporan penjualan.

**Fase lanjutan (ditunda):** auto-renew, lisensi berjenjang, review/rating, wishlist, afiliasi, multi-currency checkout, watermark PDF otomatis, dan pencarian lintas bahasa.
