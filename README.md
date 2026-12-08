# TechVerse

**Discover. Shop. Upgrade.** — toko produk digital untuk desainer, developer, dan kreator Indonesia.

TechVerse adalah aplikasi toko digital lengkap: katalog terkurasi, checkout tamu maupun akun, pembayaran Midtrans, pengiriman file privat dengan tautan bertanda tangan, lisensi software, langganan All-Access, course dengan progres, dan admin panel operasional.

Dibangun dari 18 dokumen perencanaan di [`docs/planning`](docs/planning) sebagai MVP yang bisa dijalankan lokal tanpa layanan eksternal (mode demo), namun siap diarahkan ke Midtrans, Cloudflare R2, dan Resend untuk produksi.

![Beranda TechVerse](docs/screenshots/home.png)

| Katalog | Library | Admin |
| --- | --- | --- |
| ![Katalog](docs/screenshots/catalog.png) | ![Library](docs/screenshots/library.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |

## Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript strict |
| UI | Tailwind CSS 4, komponen shadcn-style, Lucide, Sonner |
| Database | PostgreSQL 16 + Prisma 6 |
| Auth | Session cookie (HttpOnly) + Argon2id, CSRF token, role admin/support/customer |
| Pembayaran | Midtrans Snap + webhook bertanda tangan, mode mock untuk demo |
| Storage | Cloudflare R2 (presigned URL) atau local private storage untuk demo |
| Email | Resend atau mock outbox (HTML tersimpan) |
| Worker | Job table di PostgreSQL + worker in-process / proses terpisah |
| Testing | Vitest (unit + integrasi DB opsional) |

## Fitur

### Storefront
- Beranda dengan hero, kategori, produk trending, All-Access, koleksi editorial, newsletter, FAQ.
- Katalog dengan pencarian `pg_trgm`/ILIKE, filter kategori/tipe/harga, sorting, pagination.
- Halaman produk: deskripsi kaya, kurikulum course, isi bundle, FAQ, lisensi, related products.
- Koleksi kurasi, halaman kategori, halaman All-Access, cek lisensi, bantuan, halaman legal.
- Desain responsif dengan palet `#C60108 / #101010 / #F4F4F6 / #E2E2E6`, Poppins + Inter.

### Checkout & pembayaran
- Cart cookie untuk tamu, otomatis digabung saat login.
- Kupon persen/nominal dengan scope produk/kategori, batas pemakaian, dan validasi server.
- Checkout tamu atau akun (opsional membuat akun sekaligus), idempotency key, proteksi harga berubah.
- Midtrans Snap; mode demo menyediakan tombol **Simulasikan pembayaran**.
- Webhook signature SHA-512, event idempotent, deteksi pembayaran ganda/orphan, rekonsiliasi status.
- Invoice siap cetak, status pesanan dengan countdown, akses pesanan lewat cookie atau email.

### Pengiriman digital
- File disimpan privat; unduhan memakai grant token dengan hash, batas waktu, dan batas jumlah.
- Halaman unduhan yang menjelaskan sisa kuota dan masa berlaku.
- Entitlement per produk, termasuk isi bundle, dengan pencabutan otomatis saat refund penuh.
- License key dengan batas aktivasi perangkat, verifikasi mandiri, reset oleh admin.
- Library berisi pembelian, akses All-Access, lisensi, dan progres course.
- Course player dengan modul, lesson, dan penandaan selesai.

### Langganan All-Access
- Plan bulanan/tahunan, tanpa auto-charge (perpanjangan manual).
- Verifikasi email wajib sebelum berlangganan.
- Akses produk berlabel All-Access selama periode + grace; entitlement langganan punya masa berlaku.
- Pengingat H-3/H-1 dan email saat langganan berakhir.

### Admin
- Dashboard KPI, grafik penjualan 14 hari, pesanan terbaru, produk terlaris, refund/support/job.
- Produk: editor metadata, cover picker, upload file (maks. 500MB) ke storage privat, publish/unpublish, featured.
- Pesanan: detail pembayaran, refund, entitlement, lisensi, catatan internal, pembatalan, preview email.
- Refund: approve/reject/process; refund penuh mencabut akses, grant, dan lisensi.
- Langganan, lisensi (revoke/reset aktivasi), pelanggan (grant manual, nonaktifkan akun).
- Kupon, koleksi, banner, laporan + ekspor CSV, email log + job queue, audit log, pengaturan toko.

## Demo lokal

Prasyarat: **Node.js 22+**, npm. Tidak perlu PostgreSQL terpasang — repo menyertakan [embedded-postgres](https://github.com/leinelissen/embedded-postgres) untuk pengembangan.

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run db:up             # opsional; `npm run dev` menyalakan otomatis
npm run db:deploy
npm run db:seed
npm run dev
```

Buka **http://localhost:3001**. Embedded PostgreSQL berjalan di `127.0.0.1:5433` dengan data di `.pgdata/`.

`npm run dev` melakukan:
1. Menyalakan embedded PostgreSQL bila port 5433 kosong.
2. `prisma migrate deploy`.
3. Next.js dev server di port 3001.
4. Worker email/maintenance terpisah.

Jika memakai PostgreSQL eksternal, ubah `DATABASE_URL`, lalu jalankan `npx prisma migrate deploy && npm run db:seed`.

### Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@techverse.local` | `techverse-admin-2026` |
| Support | `support@techverse.local` | `techverse-support-2026` |
| Customer | `customer@techverse.local` | `techverse-customer-2026` |

Customer demo memiliki langganan All-Access aktif dan beberapa pembelian. Data seed mencakup 14 produk, 3 koleksi, 8 pesanan (termasuk pending & refund), kupon `LAUNCH25`, `HEMAT50`, `ICON20`, serta lisensi demo:

```
Produk : nextjs-saas-starter
Key    : TV-DEMO-01KM-4QXR-8T1A
Device : demo-macbook
```

### Alur coba cepat
1. Beranda → pilih produk → tambah ke cart.
2. Cart → pakai `LAUNCH25` → checkout sebagai tamu (atau buat akun).
3. Pesanan → **Simulasikan pembayaran** → akses, file, dan lisensi aktif.
4. Library → unduh file, buka course, salin license key, cek lisensi.
5. `/admin` → lihat pesanan, refund, upload produk, laporan, audit.

Panduan langkah demi langkah: [`docs/demo-script.md`](docs/demo-script.md).

## Scripts

| Command | Fungsi |
| --- | --- |
| `npm run dev` | PostgreSQL embedded + migrasi + Next + worker |
| `npm run dev:next` | Next.js saja (PG harus sudah hidup) |
| `npm run build` / `npm start` | Build & jalankan produksi (port 3001) |
| `npm run db:deploy` | Terapkan migrasi |
| `npm run db:seed` | Reset data demo + generate file produk |
| `npm run db:studio` | Prisma Studio |
| `npm run worker` | Worker standalone (node-cron) |
| `npm run test` | Unit test + integrasi DB (jika `RUN_DB_TESTS=1`) |
| `npm run test:db` | Unit + integrasi DB |
| `npm run typecheck` / `npm run lint` | Pemeriksaan statis |
| `npm run assets` | Regenerasi cover SVG & OG image |
| `npm run demo:screens` | Ambil ulang screenshot demo (Playwright) |
| `npm run e2e:smoke` | Smoke test alur course, lisensi, admin |

## Struktur

```
src/
  app/
    (store)/          # storefront: home, katalog, produk, cart, checkout, order, library, akun
    (auth)/           # masuk, daftar, lupa/reset password, verifikasi
    admin/
      (dashboard)/    # admin panel dengan sidebar
      login/          # login staff
    api/              # route handlers: auth, cart, checkout, payments, downloads, admin, worker
  components/
    store/            # header, footer, product card, checkout, library widgets
    admin/            # sidebar, product editor, upload, UI admin
    ui/               # primitives shadcn-style
    auth/             # form auth
  lib/
    commerce/         # cart, orders, refunds, licenses
    auth/             # session, password, order access, guard
    email/            # template HTML + antrean
    payments/         # klien Midtrans & signature
    access.ts         # entitlement, download grant, library
    jobs.ts           # queue PostgreSQL + worker primitives
prisma/               # schema, migrations, seed
scripts/              # embedded PG, dev orchestrator, worker, asset generator
docs/                 # planning, arsitektur, deployment, demo, API
storage/              # file privat lokal (gitignored), outbox email
```

## Keamanan utama
- Password Argon2id; session token dan grant token disimpan sebagai hash SHA-256.
- Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi; CSRF token untuk mutasi akun.
- Webhook Midtrans diverifikasi dengan signature; event unik untuk mencegah replay.
- File tidak pernah disajikan dari `public/`; akses hanya lewat route bertanda tangan berumur pendek.
- Semua aksi admin sensitif dicatat di `audit_logs` (aktor, entity, before/after, IP/UA).
- Origin check untuk mutasi browser, rate limit in-memory, dan idempotency checkout.
- Header keamanan dasar, file upload divalidasi ekstensi/ukuran, path traversal diblokir.

## Batasan demo (sesuai scope MVP)
- Midtrans, R2, dan Resend berjalan dalam mode mock/local bila kredensial kosong.
- Worker in-process cocok untuk satu instance; untuk multi-instance gunakan `POST /api/worker/tick` dari scheduler eksternal.
- Rate limit in-memory; produksi multi-instance sebaiknya memakai Redis/edge limiter.
- Tidak ada review/rating, wishlist, affiliate, DRM, multi-vendor, auto-charge, multi-currency checkout, atau pengiriman fisik.
- File demo berisi ZIP contoh; bukan aset berbayar sesungguhnya.

## Dokumentasi
- [Arsitektur & alur](docs/architecture.md)
- [API reference](docs/api.md)
- [Deployment & go-live](docs/deployment.md)
- [Demo script](docs/demo-script.md)
- [Dokumen perencanaan lengkap](docs/planning/README.md)

## Lisensi
Kode aplikasi ini dibuat untuk keperluan demo. Aset cover di `public/covers` digenerate secara programatik dan bebas dipakai untuk demo.
