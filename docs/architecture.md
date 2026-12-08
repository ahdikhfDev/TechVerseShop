# Arsitektur TechVerse

Dokumen ini merangkum bagaimana aplikasi disusun, alur penting, dan keputusan teknis utama. Detail produk ada di [`docs/planning`](planning/).

## 1. Gambaran lapisan

```
Browser
  │  HTML/RSC + fetch JSON
  ▼
Next.js App Router (server components + route handlers + server actions)
  │
  ├── Domain services (src/lib)
  │     ├── commerce: cart, orders, refunds, licenses
  │     ├── access: entitlement, download grant, library
  │     ├── auth: session, Argon2id, CSRF, order access
  │     ├── payments: Midtrans Snap + signature + reconcile
  │     ├── storage: R2 presign / local signed route
  │     ├── email: template HTML + antrean
  │     └── jobs: queue PostgreSQL + worker
  │
  ├── Prisma 6 ── PostgreSQL 16 (pg_trgm untuk pencarian)
  └── Storage privat (R2 atau ./storage)
```

Tidak ada Redis, Kafka, atau Elasticsearch. Queue memakai tabel `jobs`; pencarian memakai `pg_trgm` + `ILIKE`; rate limit MVP in-memory.

## 2. Peta modul

| Area | Lokasi | Catatan |
| --- | --- | --- |
| Storefront | `src/app/(store)` | Server components, data langsung dari Prisma |
| Auth pages | `src/app/(auth)` | Form client + API route session |
| Admin | `src/app/admin` | Layout staff, server actions untuk mutasi |
| API | `src/app/api` | JSON envelope `{ data }` / `{ error }` |
| Domain | `src/lib` | Tidak bergantung pada komponen React |
| Skema | `prisma/schema.prisma` | 32 model, enum bahasa Inggris |

## 3. Alur checkout

1. `POST /api/cart` menambah item; cart tamu diikat ke cookie `tv_cart`, cart user ke `carts.userId`.
2. Saat login/register, `mergeGuestCart` memindahkan item ke cart user dan menghapus cart tamu.
3. `POST /api/checkout`:
   - Origin check, rate limit, CSRF bila ada sesi.
   - Schema Zod memvalidasi input dan `acceptTerms`.
   - Opsional membuat akun (email belum terdaftar) + sesi.
   - `createOrder` memakai transaksi Serializable dengan retry untuk deadlock/serialization failure.
   - Harga dihitung ulang dari database; `priceSnapshot` yang berbeda memicu `PRICE_CHANGED`.
   - Kupon divalidasi ulang (aktif, periode, kuota, min belanja, scope).
   - Order + item + payment + redemption dibuat; cart dikosongkan.
   - `Idempotency-Key` unik menyimpan `requestHash`; replay dengan payload berbeda menghasilkan `IDEMPOTENCY_CONFLICT`.
4. Midtrans Snap dibuat setelah commit. Jika provider gagal, order tetap ada dan halaman pesanan menawarkan retry.
5. Cookie `tv_order_access` (HMAC, 7 hari) memberi akses ke halaman pesanan tanpa login.

### Status order

```
pending_payment ──paid──▶ fulfilled ──refund full──▶ refunded
       │                        └──refund partial──▶ partially_refunded
       ├──expired (worker)
       └──cancelled (admin)
```

Status `fulfilled` berarti akses sudah diberikan, bukan sekadar pembayaran lunas.

## 4. Pembayaran & webhook

- Signature Midtrans: `SHA512(order_id + status_code + gross_amount + server_key)`.
- Event disimpan di `payment_events` dengan `providerEventId` unik → replay tidak memproses ulang.
- `applyPaymentStatus` menangani:
  - pembayaran normal → `fulfillOrderTx`.
  - pembayaran ganda → tandai `isDuplicate` + buat refund sistem.
  - pembayaran setelah order expired/cancelled → `isOrphan` + refund sistem.
  - nominal tidak cocok → `needsReview` + audit, tidak mengubah status.
- Rekonsiliasi berkala memanggil status API untuk payment pending (live mode).

**Mode demo:** `MIDTRANS_MOCK=true` atau server key kosong. `POST /api/orders/:number/simulate-payment` memanggil jalur `applyPaymentStatus` yang sama, sehingga perilaku fulfillment identik.

## 5. Fulfillment & akses

`fulfillOrderTx` (dalam transaksi yang sama dengan pembayaran):
1. Set order `fulfilled`, `paidAt`, `fulfilledAt`.
2. Untuk item produk:
   - Buat/reuse `entitlement` unik per `(orderItemId, productId)`.
   - Terbitkan `license_key` bila produk `licenseRequired`.
   - Buat `download_grant` untuk file default release dengan TTL + batas unduhan.
3. Untuk bundle: ulangi untuk setiap `bundleItem.includedProduct` dengan `sourceType=bundle`.
4. Untuk item plan: aktifkan/perpanjang `subscription` (30/365 hari, tanpa auto-charge).
5. Tambah `salesCount`, tulis audit, antrekan email receipt + download.

### Download grant
- Token acak 32 byte; hanya hash SHA-256 yang disimpan.
- Halaman `/download/:token` melakukan **peek** (tanpa menambah counter).
- `/api/download/:token` memvalidasi grant + entitlement, menaikkan `downloadsUsed`, mencatat `download_events`, lalu redirect ke:
  - R2 presigned URL (5 menit), atau
  - `/api/storage/local` dengan signature HMAC lokal.
- Library membuat grant baru (30 menit, 3 unduhan) lewat `/api/library/download`.

### All-Access
- `getActiveSubscription` memakai periode + grace (`SUBSCRIPTION_GRACE_DAYS`).
- Produk `includedInSubscription` dapat diakses tanpa entitlement permanen.
- Unduhan produk langganan membuat entitlement `subscription` lazy dengan `expiresAt` = akhir periode + grace.
- Lisensi yang diterbitkan tetap ada setelah langganan berakhir; akses baru berhenti.

### Lisensi
- `verifyLicense` mencari key berdasarkan produk; instance yang sama tidak menambah kuota.
- Aktivasi baru dicatat di `license_activations` dengan unique `(licenseId, instanceId)`.
- Admin bisa revoke atau reset aktivasi. Refund penuh mencabut lisensi.

## 6. Refund

- Refund diminta dari admin (atau sistem untuk duplicate/orphan).
- `processRefund` memvalidasi total refund ≤ nominal pembayaran.
- Full refund → order/payment `refunded`, seluruh entitlement/grant/lisensi order dicabut.
- Partial refund → status `partially_refunded`, akses dipertahankan.
- Email `refund_processed` diantrekan setelah commit.

## 7. Pencarian & katalog

- `searchProducts` memakai `contains` (ILIKE) pada title/description/tag, plus filter kategori/tipe/harga.
- Indeks GIN trigram ditambahkan lewat migrasi:
  - `products.title`, `products.short_description`, `products.description`.
- Sorting harga dilakukan in-memory untuk page terkait (dataset MVP kecil); sorting populer/terbaru di database.

## 8. Auth & otorisasi

- Session token acak 32 byte; hash disimpan di `sessions`; cookie `tv_session` HttpOnly.
- CSRF token per sesi; cookie non-HttpOnly `tv_csrf` + header `x-csrf-token` harus sama.
- `requireUser`, `requireStaff`, `requireAdmin` untuk halaman; `guard` untuk API mutations.
- Role: `customer` (toko), `support` (lihat & catatan), `admin` (semua aksi).
- Order access: login pemilik, staff, atau cookie HMAC `tv_order_access`; alternatif verifikasi email di `/api/orders/:number/access`.

## 9. Job & worker

- `jobs` menyimpan `type`, `payload`, `status`, `attempts`, `nextRunAt`, `dedupeKey`.
- Klaim job memakai `FOR UPDATE SKIP LOCKED`, sehingga aman untuk beberapa worker.
- Retry exponential backoff hingga 5 attempt; job stale (>10 menit) dikembalikan ke queue.
- Worker menjalankan:
  - email queue (template HTML).
  - expire order pending.
  - expire langganan + pengingat H-3/H-1.
  - rekonsiliasi pembayaran (live).
- Dua mode:
  - `npm run dev` → worker proses terpisah (`scripts/worker.ts`, node-cron).
  - Produksi single instance → `npm run worker` di samping `npm start`.
  - Multi-instance/serverless → `POST /api/worker/tick` dengan `Authorization: Bearer $CRON_SECRET`.

## 10. Admin

- Server actions di `src/app/admin/actions.ts`; semua aksi penting melalui `requireAdmin`/`requireStaff`.
- Upload file lewat route handler multipart (`/api/admin/upload`), validasi ekstensi dan ukuran 500MB.
- Preview email dibaca dari payload `email_logs` (sandbox CSP).
- Audit log mencatat aktor, aksi, entity, before/after.

## 11. Keputusan & tradeoff

| Keputusan | Alasan |
| --- | --- |
| Embedded Postgres untuk dev | Tanpa dependensi sistem; mudah direproduksi |
| Mode mock untuk Midtrans/R2/email | Demo dapat dijalankan offline, tetapi jalur kode live tetap ada |
| Server actions untuk admin | Sedikit boilerplate, type-safe, cocok untuk form internal |
| Route handlers untuk publik | Kontrak JSON jelas, mudah diuji dan dipakai klien lain |
| Harga integer IDR | Menghindari floating point; Midtrans memakai integer |
| Token hash di database | Bocor database tidak langsung membocorkan sesi/grant |
| Tanpa cache CDN untuk halaman akun | Data pribadi; halaman toko dinamis demi kesederhanaan |
| Worker timer + cron endpoint | Fleksibel untuk single instance maupun serverless |

## 12. Ekstensi yang mudah ditambahkan

- Review/rating: model baru + agregasi, tidak mengubah order.
- Wishlist: tabel `wishlists` dengan unique user/product.
- Multi-currency: `ProductPrice` sudah memiliki `currency`; checkout masih dikunci IDR.
- Redis rate limit: ganti implementasi `rateLimit` di `src/lib/api.ts`.
- Object storage lain: adapter di `src/lib/storage.ts`.
- Tambah provider pembayaran: buat modul baru dan panggil `applyPaymentStatus`.
