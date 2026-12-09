# DwiKuntoroTech

**TechVerse — Discover. Shop. Upgrade.** Toko produk digital lengkap untuk desainer, developer, dan kreator Indonesia: katalog terkurasi, checkout tamu maupun akun, pembayaran Midtrans, pengiriman file privat, lisensi software, langganan All-Access, course dengan progres, dan admin panel operasional.

> Repo ini bernama **DwiKuntoroTech**; brand produk yang dipakai di aplikasi adalah **DwiKuntoroTech**. Nama, logo, warna, dan konten toko bisa diganti tanpa mengubah alur bisnis. Dokumen perencanaan lengkap ada di [`docs/planning`](docs/planning).

Status: **MVP lengkap, berjalan lokal, siap diuji dengan mode demo.** Integrasi Midtrans, Cloudflare R2, dan Resend sudah diimplementasikan lewat adapter; tinggal mengisi kredensial untuk mode live. Bukti implementasi dan hal yang belum diuji ada di [`docs/acceptance.md`](docs/acceptance.md).

![Beranda DwiKuntoroTech](docs/screenshots/home.png)

## Daftar isi

- [Kenapa aplikasi ini dibuat](#kenapa-aplikasi-ini-dibuat)
- [Fitur lengkap](#fitur-lengkap)
- [Screenshot UI](#screenshot-ui)
- [Alur pemakaian detail](#alur-pemakaian-detail)
- [Arti status](#arti-status)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Akun demo](#akun-demo)
- [Mode demo vs mode live](#mode-demo-vs-mode-live)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Stack, arsitektur, dan struktur repo](#stack-arsitektur-dan-struktur-repo)
- [Model database](#model-database)
- [API ringkas](#api-ringkas)
- [Testing](#testing)
- [Deployment](#deployment)
- [Batasan MVP & roadmap](#batasan-mvp--roadmap)
- [Dokumentasi tambahan](#dokumentasi-tambahan)
- [Lisensi](#lisensi)

## Kenapa aplikasi ini dibuat

Produk digital sering dijual lewat file yang ditempel di Google Drive, link publik yang bocor, dan rekap pesanan manual. Akibatnya:

- file bisa dibagikan ulang tanpa kontrol;
- pembeli bingung membedakan "sudah bayar" dan "sudah dapat akses";
- lisensi software tidak tercatat perangkatnya;
- langganan dan konten katalog tidak punya batas akses yang jelas;
- admin tidak punya satu tempat untuk pesanan, refund, kupon, dan laporan;
- pembeli tamu dipaksa membuat akun, atau sebaliknya akun tidak terhubung ke pembelian.

DwiKuntoroTech menyelesaikan itu dengan satu jalur yang konsisten:

```text
Lihat katalog → tambah ke cart → checkout (tamu/akun) → bayar via Midtrans
→ webhook terverifikasi → order fulfilled → entitlement + license + download grant
→ email akses → library / course / invoice → refund & audit rapi
```

Cocok untuk:

- kreator yang menjual template, preset, e-book, course, software, dan bundle;
- tim kecil yang butuh toko digital dengan admin operasional;
- developer yang ingin memakai atau memodifikasi aplikasi;
- demo produk yang perlu berjalan lokal tanpa kredensial pihak ketiga.

## Fitur lengkap

### Untuk pelanggan

| Fitur | Perilaku detail |
|---|---|
| Beranda | Hero merah, kategori, produk ramai, All-Access, koleksi editorial, newsletter, FAQ, dan trust strip. |
| Katalog | Pencarian judul/deskripsi/tag dengan `pg_trgm` + ILIKE, filter kategori/tipe/harga, sorting populer/terbaru/harga, pagination. |
| Halaman produk | Cover, deskripsi kaya, harga coret, diskon, badge All-Access, kurikulum course, isi bundle, FAQ, related products, dan info lisensi. |
| Kategori & koleksi | Halaman kategori dengan filter, koleksi kurasi yang dikelola admin. |
| Cart tamu | Cookie `tv_cart`; tidak perlu akun untuk mulai belanja. Cart otomatis digabung saat login/daftar. |
| Kupon | Persen atau nominal, scope semua/produk/kategori, minimum belanja, batas pemakaian, periode aktif. |
| Checkout tamu | Nama, email, WhatsApp opsional, accept terms, idempotency key, dan proteksi harga berubah. |
| Checkout akun | Prefill profil, order terhubung ke user, dan pembelian lama ikut terklaim berdasarkan email. |
| Buat akun saat checkout | Opsional; akun langsung dibuat dan sesi login aktif setelah order. |
| Midtrans Snap | QRIS, e-wallet, VA, dan metode yang diaktifkan di akun Midtrans. Mode demo punya tombol simulasi pembayaran. |
| Halaman pesanan | Status, countdown pembayaran, item, pembayaran, refund, akses, lisensi, invoice, dan bantuan. |
| Akses pesanan | Pemilik akun, staff, cookie akses pesanan, atau verifikasi email pembeli. |
| Invoice | Halaman siap cetak / simpan PDF, berisi identitas pembeli, item, total, metode, dan status. |
| Library | Produk dimiliki, akses All-Access, license key, tombol unduh baru, dan detail produk. |
| Course | Modul, lesson, durasi, progres, penandaan selesai, dan navigasi antar lesson. |
| Download | Tautan privat bertanda tangan, batas waktu, batas jumlah unduhan, dan halaman unduhan yang menjelaskan sisa kuota. |
| Cek lisensi | Verifikasi produk + key + ID perangkat; aktivasi baru dihitung, instance yang sama tidak menambah kuota. |
| All-Access | Plan bulanan/tahunan, akses katalog selama periode + grace, tanpa auto-charge, bisa berhenti kapan saja. |
| Akun | Profil, WhatsApp, preferensi newsletter, perubahan password, verifikasi email, dan riwayat pesanan. |
| Newsletter | Form subscribe, unsubscribe, dan sinkronisasi opt-in akun. |
| Bantuan | Form kontak yang menyimpan tiket support, FAQ, dan info kontak. |

### Untuk admin

| Menu | Kemampuan |
|---|---|
| Login staff | Email + password Argon2id, session cookie HttpOnly, CSRF double-submit, dan audit login. |
| Dashboard | Pendapatan 30 hari, pesanan baru, pelanggan baru, refund/support/job gagal, grafik 14 hari, pesanan terbaru, produk terlaris, dan langganan yang segera berakhir. |
| Produk | Daftar + pencarian/filter status, editor metadata, cover picker, harga, versi, batas unduh, aktivasi, flag All-Access, SEO, publish/unpublish, dan featured. |
| Upload file | Multipart ke storage privat, validasi format dan ukuran maksimal 500MB, otomatis membuat release + file record. |
| Pesanan | Daftar + filter status/pencarian, detail item, pembayaran, refund, entitlement, lisensi, catatan internal, pembatalan, dan email transaksi. |
| Refund | Request → approve/reject → process; validasi total refund tidak melebihi pembayaran; refund penuh mencabut akses, grant, dan lisensi. |
| Langganan | Statistik aktif/berakhir/cancel, daftar langganan, edit harga/nama/status plan. |
| Lisensi | Daftar key, produk, pelanggan, aktivasi, status; reset aktivasi dan cabut lisensi. |
| Pelanggan | Pencarian, profil, total belanja, pesanan, entitlement, lisensi, langganan, aktif/nonaktif akun, dan grant akses manual. |
| Kupon | CRUD kupon, scope produk/kategori, periode, kuota, dan toggle aktif. |
| Koleksi | CRUD koleksi, cover, urutan, status, dan pemilihan produk. |
| Banner | CRUD banner promosi dengan warna, CTA, gambar, urutan, dan status. |
| Laporan | Rentang 7/30/90 hari, bruto, refund, net revenue, AOV, unit, penjualan harian, produk teratas, kategori, metode pembayaran, MRR/ARR, dan ekspor CSV. |
| Email & job | Log email, preview HTML, retry, status job queue, dan cron endpoint. |
| Audit log | Aktor, aksi, entity, before/after, waktu, IP/UA. Read-only. |
| Pengaturan | Nama toko, tagline, email support, batas unduh, TTL grant, expiry order, grace langganan, teks lisensi, newsletter, reminder H-3/H-1, dan status provider. |
| Peran | Admin penuh; support dapat melihat operasional dan menambah catatan/retry email; aksi uang, konten, dan pengaturan dibatasi admin di server action. |

### Otomatis di belakang layar

Worker memakai tabel `jobs` di PostgreSQL, tanpa Redis/Kafka:

- mengirim email transaksional (receipt, download, verifikasi, reset, refund, langganan);
- melepas order `pending_payment` yang kedaluwarsa;
- menandai langganan berakhir setelah periode + grace;
- mengirim pengingat H-3/H-1;
- rekonsiliasi payment pending ke Midtrans (live);
- retry job dengan exponential backoff hingga 5 attempt;
- membersihkan job selesai/gagal yang lama.

Klaim job memakai `FOR UPDATE SKIP LOCKED`, aman untuk beberapa worker. Mode lokal menjalankan worker proses terpisah; produksi bisa memakai `npm run worker` atau scheduler eksternal ke `POST /api/worker/tick`.

### Keamanan dan integritas data

- Harga, diskon, dan total selalu dihitung ulang di server; nominal dari browser diabaikan.
- Password Argon2id; session token dan download grant disimpan sebagai hash SHA-256.
- Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi; CSRF token untuk mutasi akun.
- Webhook Midtrans diverifikasi signature SHA-512 + `timingSafeEqual` + kecocokan nominal.
- Event webhook idempoten lewat `providerEventId` unik; pembayaran ganda/orphan menghasilkan refund sistem.
- Checkout memakai idempotency key + `requestHash`; payload berbeda ditolak.
- File produk tidak pernah berada di `public/`; akses hanya lewat grant + signed URL berumur pendek.
- Refund divalidasi dalam transaksi; refund penuh mencabut entitlement, grant, dan license key.
- Order access memakai cookie HMAC; alternatif verifikasi email pembeli.
- Semua waktu disimpan UTC dan ditampilkan `Asia/Jakarta`; uang integer rupiah.
- Audit log untuk aksi sensitif; upload divalidasi ekstensi/ukuran; path traversal diblokir.

## Screenshot UI

Semua screenshot memakai data demo dan tersimpan di [`docs/screenshots/`](docs/screenshots).

| Beranda | Katalog |
|---|---|
| ![Beranda](docs/screenshots/home.png) | ![Katalog](docs/screenshots/catalog.png) |

| Detail produk | Cart |
|---|---|
| ![Produk](docs/screenshots/product.png) | ![Cart](docs/screenshots/cart.png) |

| Checkout | Pesanan selesai |
|---|---|
| ![Checkout](docs/screenshots/checkout.png) | ![Pesanan](docs/screenshots/order-fulfilled.png) |

| Library | Course |
|---|---|
| ![Library](docs/screenshots/library.png) | ![Course](docs/screenshots/course.png) |

| Cek lisensi | Halaman unduhan |
|---|---|
| ![Lisensi](docs/screenshots/license-result.png) | ![Unduhan](docs/screenshots/download.png) |

| Admin dashboard | Admin produk |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin produk](docs/screenshots/admin-products.png) |

| Admin pesanan | Admin laporan |
|---|---|
| ![Admin pesanan](docs/screenshots/admin-orders.png) | ![Admin laporan](docs/screenshots/admin-reports.png) |

| Editor produk | Mobile |
|---|---|
| ![Editor produk](docs/screenshots/admin-product-editor.png) | ![Mobile](docs/screenshots/mobile-home.png) |

## Alur pemakaian detail

### 1. Menjelajah katalog

- Beranda mengambil kategori, produk terlaris, produk pilihan, koleksi, plan, dan statistik langsung dari database.
- Pencarian memakai `contains` (ILIKE) pada judul, deskripsi, dan tag. Indeks GIN trigram dibuat di migrasi.
- Filter kategori/tipe/harga disusun sebagai URL sehingga bisa dibagikan dan di-refresh.
- Sorting harga dilakukan di memori untuk page terkait; dataset MVP kecil.

### 2. Cart dan kupon

- Tamu mendapat cookie `tv_cart`; cart disimpan di tabel `carts` dengan `sessionId`.
- User login memakai cart `userId`; saat login/register cart tamu digabung otomatis.
- Menambah produk memakai `upsert` unik `(cartId, productId)`, sehingga klik berulang tidak menggandakan item.
- Kupon divalidasi ulang saat checkout: aktif, periode, kuota, minimum belanja, scope, dan item yang eligible.
- Diskon dialokasikan ke item agar invoice dan order item konsisten.

### 3. Checkout

- `POST /api/checkout` memeriksa origin, rate limit, CSRF bila ada sesi, dan schema Zod.
- Semua harga dihitung ulang dari `product_prices`; `priceSnapshot` berbeda memicu `PRICE_CHANGED`.
- Transaksi Serializable + retry menangani deadlock/serialization failure.
- Order, item, payment, dan coupon redemption dibuat dalam satu transaksi; cart dikosongkan.
- Midtrans Snap dibuat setelah commit. Jika provider gagal, order tetap ada dan halaman pesanan menawarkan retry.
- Idempotency key mencegah order ganda; replay dengan payload berbeda menghasilkan `IDEMPOTENCY_CONFLICT`.
- Cookie `tv_order_access` memberi akses ke halaman pesanan tanpa login.

### 4. Pembayaran dan fulfillment

- Webhook Midtrans memverifikasi signature dan nominal.
- Event disimpan di `payment_events`; event yang sama tidak diproses ulang.
- Saat lunas, `fulfillOrderTx` dalam transaksi yang sama:
  1. set order `fulfilled`, `paidAt`, `fulfilledAt`;
  2. buat/reuse entitlement per `(orderItemId, productId)`;
  3. terbitkan license key bila produk membutuhkan lisensi;
  4. buat download grant untuk file default release;
  5. ulangi untuk produk di dalam bundle;
  6. aktifkan/perpanjang langganan untuk item plan;
  7. tambah `salesCount`, tulis audit, antrekan email.
- Pembayaran ganda ditandai `isDuplicate` dan dibuat refund sistem; pembayaran setelah order expired dicatat `isOrphan`.

### 5. Unduhan

- Grant token acak 32 byte; hanya hash yang disimpan.
- Halaman `/download/:token` melakukan peek tanpa menambah counter.
- Tombol unduh memanggil `/api/download/:token`, menaikkan `downloadsUsed`, mencatat `download_events`, lalu redirect:
  - R2 presigned URL 5 menit, atau
  - route lokal bertanda tangan HMAC.
- Library selalu bisa membuat grant baru (30 menit, 3 unduhan).

### 6. Lisensi software

- Verifikasi membutuhkan produk, key, dan ID perangkat.
- Instance yang sama tidak menambah kuota; instance baru mencatat `license_activations`.
- Batas aktivasi per produk; admin dapat reset aktivasi atau mencabut lisensi.
- Lisensi yang diterbitkan saat All-Access aktif tetap berlaku setelah langganan berakhir.

### 7. All-Access

- Verifikasi email wajib sebelum berlangganan.
- Plan bulanan 30 hari, tahunan 365 hari; perpanjangan manual, tanpa auto-charge.
- Produk `includedInSubscription` dapat diakses tanpa entitlement permanen.
- Entitlement langganan dibuat lazy saat unduhan pertama dengan `expiresAt` = akhir periode + grace.
- Pengingat H-3/H-1 dan email saat langganan berakhir.

### 8. Refund

- Refund diminta dari admin (atau sistem untuk duplicate/orphan).
- Approve → process; total refund divalidasi ≤ nominal pembayaran.
- Full refund: order/payment `refunded`, seluruh entitlement/grant/lisensi order dicabut.
- Partial refund: status `partially_refunded`, akses dipertahankan.
- Transfer dana live dilakukan manual di dashboard Midtrans; aplikasi mencatat keputusan dan mencabut akses.

## Arti status

### Status order

| Status | Arti |
|---|---|
| `pending_payment` | Order dibuat, menunggu pembayaran. Kedaluwarsa sesuai `ORDER_EXPIRY_MINUTES`. |
| `fulfilled` | Pembayaran diterima dan akses sudah diberikan. |
| `expired` | Batas waktu pembayaran habis; worker mengubah status. |
| `cancelled` | Dibatalkan admin/staff sebelum dibayar. |
| `refunded` | Refund penuh diproses; akses dicabut. |
| `partially_refunded` | Refund sebagian; akses dipertahankan. |

### Status payment

`pending`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`. Flag tambahan: `isDuplicate`, `isOrphan`, `needsReview`.

### Status entitlement

- `sourceType`: `purchase`, `bundle`, `manual`, `subscription`.
- `revokedAt` menandai akses dicabut; `expiresAt` untuk akses langganan.

### Status lisensi

`active`, `revoked`, `expired`. Aktivasi perangkat dicatat di `license_activations` dengan unique `(licenseId, instanceId)`.

## Menjalankan secara lokal

Prasyarat: **Node.js 22+**, npm. Tidak perlu PostgreSQL terpasang — repo menyertakan `embedded-postgres` untuk pengembangan.

```powershell
cd C:\Users\ahdik\.t3\projects\techverse
npm install
copy .env.example .env
npm run db:deploy
npm run db:seed
npm run dev
```

Buka **http://localhost:3001**.

`npm run dev` melakukan:

1. menyalakan embedded PostgreSQL di port 5433 bila port kosong;
2. `prisma migrate deploy`;
3. Next.js dev server di port 3001;
4. worker email/maintenance proses terpisah.

Data PostgreSQL disimpan di `.pgdata/` (gitignored). File produk demo disimpan di `storage/` (gitignored) dan dibuat ulang oleh seed.

### Memakai PostgreSQL eksternal

Ubah `DATABASE_URL` di `.env`, lalu:

```powershell
npx prisma migrate deploy
npm run db:seed
npm run dev:next
npm run worker
```

### Reset data demo

```powershell
npm run db:reset
npm run db:seed
```

`db:seed` bersifat **destruktif** (TRUNCATE) dan hanya untuk demo/staging.

## Akun demo

| Peran | Email | Password | Catatan |
|---|---|---|---|
| Admin | `admin@techverse.local` | `techverse-admin-2026` | Akses penuh admin panel |
| Support | `support@techverse.local` | `techverse-support-2026` | Operasional terbatas |
| Customer | `customer@techverse.local` | `techverse-customer-2026` | Punya pembelian + All-Access aktif |

Customer demo: Rani Putri, langganan **All-Access Bulanan** aktif, pembelian Aurora UI Kit, Icon Forge, Fintech Dashboard Kit, dan course Design System.

Lisensi demo:

```text
Produk : nextjs-saas-starter
Key    : TV-DEMO-01KM-4QXR-8T1A
Device : demo-macbook
```

Kupon demo:

| Kode | Tipe | Ketentuan |
|---|---|---|
| `LAUNCH25` | 25% | Min. belanja Rp100.000 |
| `HEMAT50` | Rp50.000 | Min. belanja Rp300.000 |
| `ICON20` | 20% | Khusus Icon Forge |

## Mode demo vs mode live

| Layanan | Mode demo (default) | Mode live |
|---|---|---|
| Midtrans | `MIDTRANS_MOCK=true`, tombol **Simulasikan pembayaran** | Isi server/client key, `MIDTRANS_MOCK=false`, daftarkan webhook `/api/payments/midtrans/webhook` |
| Storage | `STORAGE_DRIVER=local`, file di `./storage`, signed route lokal | `STORAGE_DRIVER=r2`, bucket privat + presigned URL 5 menit |
| Email | `EMAIL_DRIVER=mock`, HTML ditulis ke `storage/outbox` | `EMAIL_DRIVER=resend` + `RESEND_API_KEY` + domain terverifikasi |
| Worker | Proses `scripts/worker.ts` saat `npm run dev` | `npm run worker` atau cron ke `POST /api/worker/tick` |
| Antrean | Tabel `jobs` PostgreSQL | Tabel yang sama; aman untuk beberapa worker |

Mode demo tetap memakai jalur kode yang sama dengan live (fulfillment, webhook handler, grant, audit), sehingga perilaku bisnis bisa diuji tanpa kredensial.

## Environment variables

| Variable | Default demo | Keterangan |
|---|---|---|
| `NODE_ENV` | `development` | `production` mengaktifkan cookie secure + log JSON |
| `APP_BASE_URL` | `http://localhost:3001` | Base URL email, signed URL, origin check |
| `PORT` | `3001` | Port Next.js |
| `DATABASE_URL` | `postgresql://postgres:postgres@127.0.0.1:5433/techverse?schema=public` | Koneksi PostgreSQL |
| `SESSION_SECRET` | dev secret | Minimal 32 karakter; ganti di produksi |
| `SEED_*` | akun demo | Email/password seed |
| `MIDTRANS_MOCK` | `true` | `false` untuk live |
| `MIDTRANS_IS_PRODUCTION` | `false` | `true` untuk produksi |
| `MIDTRANS_SERVER_KEY` / `CLIENT_KEY` | kosong | Kredensial Midtrans |
| `STORAGE_DRIVER` | `local` | `local` atau `r2` |
| `LOCAL_STORAGE_DIR` | `./storage` | Direktori file privat lokal |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | kosong | Kredensial R2 |
| `R2_PUBLIC_BASE_URL` | kosong | Untuk aset publik masa depan, bukan file produk |
| `EMAIL_DRIVER` | `mock` | `mock` atau `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | kosong / local | Pengiriman email live |
| `CRON_SECRET` | `dev-cron-secret` | Bearer token endpoint worker |
| `LOG_LEVEL` | `info` | Level pino |
| `WORKER_ENABLED` | `true` | Worker in-process (jika dipakai) |
| `ORDER_EXPIRY_MINUTES` | `60` | Batas pembayaran |
| `SUBSCRIPTION_GRACE_DAYS` | `3` | Grace akses setelah periode |
| `DOWNLOAD_LIMIT` | `5` | Default batas unduhan |
| `GRANT_TTL_HOURS` | `72` | TTL grant dari email |

Salin [`.env.example`](.env.example) untuk daftar lengkap.

## Scripts

| Command | Fungsi |
|---|---|
| `npm run dev` | PostgreSQL embedded + migrasi + Next + worker |
| `npm run dev:next` | Next.js saja |
| `npm run dev:worker` | Worker watch mode |
| `npm run build` / `npm start` | Build & produksi (port 3001) |
| `npm run db:deploy` | Terapkan migrasi |
| `npm run db:seed` | Reset data demo + generate file produk |
| `npm run db:studio` | Prisma Studio |
| `npm run db:reset` | Reset database |
| `npm run worker` | Worker standalone (node-cron) |
| `npm run test` | Unit test |
| `npm run test:db` | Unit + integrasi database |
| `npm run typecheck` / `npm run lint` | Pemeriksaan statis |
| `npm run assets` | Regenerasi cover SVG & OG image |
| `npm run demo:screens` | Ambil ulang screenshot demo |
| `npm run e2e:smoke` | Smoke test alur course, lisensi, admin |

## Stack, arsitektur, dan struktur repo

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 15 App Router, React 19, TypeScript strict |
| UI | Tailwind CSS 4, komponen shadcn-style, Lucide, Sonner |
| Database | PostgreSQL 16 + Prisma 6 |
| Auth | Session cookie HttpOnly + Argon2id + CSRF + role admin/support/customer |
| Pembayaran | Midtrans Snap + webhook signature; mock untuk demo |
| Storage | Cloudflare R2 presigned URL / local signed route |
| Email | Resend / mock outbox HTML |
| Worker | Tabel `jobs` PostgreSQL + worker in-process/standalone |
| Testing | Vitest + Playwright smoke |

Alur request:

```text
Browser
  │ HTML/RSC + fetch JSON
  ▼
Next.js App Router (server components + route handlers + server actions)
  │
  ├── src/lib (domain services)
  │     ├── commerce: cart, orders, refunds, licenses
  │     ├── access: entitlement, download grant, library
  │     ├── auth: session, Argon2id, CSRF, order access
  │     ├── payments: Midtrans Snap + signature + reconcile
  │     ├── storage: R2 presign / local signed route
  │     ├── email: template HTML + antrean
  │     └── jobs: queue PostgreSQL + worker
  │
  ├── Prisma 6 ── PostgreSQL 16 (pg_trgm)
  └── Storage privat (R2 atau ./storage)
```

Struktur folder:

```text
src/
  app/
    (store)/          # home, katalog, produk, cart, checkout, order, library, akun
    (auth)/           # masuk, daftar, lupa/reset password, verifikasi
    admin/
      (dashboard)/    # admin panel + sidebar
      login/          # login staff
      actions.ts      # server actions admin
    api/              # route handlers publik & admin
  components/
    store/            # header, footer, product card, checkout, library
    admin/            # sidebar, editor produk, upload, UI admin
    auth/             # form auth
    ui/               # primitives shadcn-style
  lib/
    commerce/         # cart, orders, refunds, licenses
    auth/             # session, password, order access, guard
    email/            # template + antrean
    payments/         # Midtrans client & signature
    access.ts         # entitlement, download grant, library
    jobs.ts           # queue PostgreSQL + worker primitives
prisma/               # schema, migrations, seed
scripts/              # embedded PG, dev orchestrator, worker, assets, E2E
docs/                 # planning, arsitektur, deployment, demo, API
storage/              # file privat lokal (gitignored), outbox email
```

Dokumen arsitektur lengkap: [`docs/architecture.md`](docs/architecture.md).

## Model database

32 model Prisma, enum bahasa Inggris, relasi dan unique constraint eksplisit:

| Kelompok | Model |
|---|---|
| Identitas | `User`, `Session`, `EmailVerificationToken`, `PasswordResetToken` |
| Katalog | `ProductCategory`, `Product`, `ProductPrice`, `Tag`, `ProductTag`, `ProductMedia`, `ProductRelease`, `ProductFile`, `ProductFaq`, `BundleItem` |
| Course | `CourseModule`, `Lesson`, `LessonProgress` |
| Merchandising | `Collection`, `CollectionProduct`, `Banner` |
| Transaksi | `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`, `PaymentEvent`, `Refund`, `Coupon`, `CouponRedemption` |
| Langganan | `SubscriptionPlan`, `Subscription` |
| Akses digital | `Entitlement`, `DownloadGrant`, `DownloadEvent`, `LicenseKey`, `LicenseActivation` |
| Operasional | `Setting`, `NewsletterSubscriber`, `SupportMessage`, `EmailLog`, `Job`, `AuditLog` |

Highlight constraint penting:

- `Product.slug` unik; `ProductPrice` unik per `(productId, currency)`.
- `CartItem` unik per `(cartId, productId)`.
- `Order.idempotencyKey` unik; `Payment.providerOrderId` unik; `PaymentEvent.providerEventId` unik.
- `Entitlement` unik per `(orderItemId, productId)`; `DownloadGrant.tokenHash` unik.
- `LicenseKey.key` unik; `LicenseActivation` unik per `(licenseId, instanceId)`.
- `LessonProgress` unik per `(userId, lessonId)`.
- Index trigram pada `products.title`, `products.short_description`, `products.description`.

## API ringkas

Semua endpoint mengembalikan `{ data }` atau `{ error: { code, message, details, requestId } }`.

| Area | Endpoint |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/logout`, `/forgot`, `/reset`, `/resend-verification` |
| Cart | `GET/POST /api/cart`, `DELETE /api/cart/items/:productId`, `POST/DELETE /api/cart/coupon` |
| Checkout | `POST /api/checkout`, `POST /api/checkout/subscription` |
| Pesanan | `POST /api/orders/:orderNumber/access`, `/simulate-payment`, `/retry-payment`, `/download` |
| Pembayaran | `POST /api/payments/midtrans/webhook` |
| Akses | `POST /api/library/download`, `POST /api/licenses/verify`, `GET /api/download/:token` |
| Course | `POST /api/lesson-progress` |
| Publik | `POST /api/newsletter`, `POST /api/contact`, `GET /api/health` |
| Admin | `POST /api/admin/upload`, `GET /api/admin/emails/:id/preview`, `GET /api/admin/reports/export?days=30` |
| Worker | `GET/POST /api/worker/tick` (Bearer `CRON_SECRET`) |

Referensi lengkap: [`docs/api.md`](docs/api.md).

## Testing

```powershell
npm run typecheck
npm run lint
npm run test        # unit
npm run test:db     # unit + integrasi seed database
npm run e2e:smoke   # butuh server dev berjalan
```

Status terakhir:

- `typecheck` — lolos
- `lint` — 0 error, 0 warning
- unit + integrasi — **31 test lolos**
- build produksi — lolos, 35 route
- E2E smoke — **7/7 lolos** (checkout tamu, pembayaran demo, download, course progress, verifikasi lisensi, simpan produk admin, refund seed)
- production server (`npm start`) — health + halaman utama 200

Cakupan test ada di [`tests/`](tests) dan [`docs/acceptance.md`](docs/acceptance.md).

## Deployment

Panduan lengkap: [`docs/deployment.md`](docs/deployment.md). Ringkas:

1. Siapkan PostgreSQL 16, domain HTTPS, Midtrans, R2, dan Resend.
2. Isi environment produksi; jangan jalankan seed demo.
3. `npm ci && npx prisma migrate deploy && npm run build`.
4. Jalankan `npm start` (standalone) + `npm run worker`, atau cron ke `/api/worker/tick`.
5. Daftarkan webhook Midtrans ke `https://domain/api/payments/midtrans/webhook`.
6. Uji checkout, pembayaran, unduhan, refund, lisensi, dan langganan sebelum go-live.

Checklist produksi dan catatan keamanan ada di dokumen deployment.

## Batasan MVP & roadmap

Sesuai scope perencanaan, MVP **tidak** mencakup:

- review/rating produk, wishlist, affiliate;
- multi-vendor;
- auto-charge langganan;
- DRM;
- multi-currency checkout (model harga sudah punya `currency`, checkout dikunci IDR);
- pengiriman fisik;
- aplikasi native.

Batasan teknis:

- Rate limit in-memory; multi-instance sebaiknya memakai Redis/edge limiter.
- Refund Midtrans dilakukan manual di dashboard provider; aplikasi mencatat proses dan mencabut akses.
- Live Midtrans/R2/Resend belum diuji dengan kredensial asli.
- Pencarian memakai `pg_trgm` + ILIKE, bukan semantic search.

Roadmap yang mudah ditambahkan: review/rating, wishlist, multi-currency, Redis rate limit, refund otomatis Midtrans, dan storage adapter lain.

## Dokumentasi tambahan

- [Arsitektur & alur](docs/architecture.md)
- [API reference](docs/api.md)
- [Deployment & go-live](docs/deployment.md)
- [Demo script](docs/demo-script.md)
- [Acceptance checklist](docs/acceptance.md)
- [Dokumen perencanaan lengkap](docs/planning/README.md)

## Lisensi

Kode aplikasi ini dibuat untuk keperluan demo. Aset cover di `public/covers` digenerate secara programatik dan bebas dipakai untuk demo. Produk, merek, dan data demo tidak untuk dijual sebagai aset berbayar.
