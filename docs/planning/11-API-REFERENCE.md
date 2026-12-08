# 11 — API Reference

## Conventions

- Base: `/api`; halaman SSR memakai route Next.js, bukan API, kecuali butuh data klien.
- JSON UTF-8; waktu ISO 8601 UTC; uang integer minor unit + `currency`.
- Nama field `camelCase`; ID string; orderNumber di URL publik.
- Setiap response punya `X-Request-Id`.
- Error shape konsisten (lihat `13`).

## Response envelope

Single:

```json
{ "data": { "id": "prd_01J...", "title": "Template Dashboard SaaS" } }
```

List:

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
```

Error:

```json
{
  "error": {
    "code": "COUPON_EXHAUSTED",
    "message": "Kupon ini sudah mencapai batas pemakaian.",
    "details": [{ "field": "coupon", "message": "tidak valid" }],
    "requestId": "req_01J..."
  }
}
```

## Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Status app, DB, storage, worker terakhir |

## Public catalog

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/products?q=&category=&kind=&tag=&minPrice=&maxPrice=&sort=&page=&limit=` | Daftar produk publish |
| GET | `/api/products/:slug` | Detail produk + media + file preview + lesson metadata |
| GET | `/api/products/:slug/related` | Produk terkait |
| GET | `/api/categories` | Kategori aktif |
| GET | `/api/collections` | Koleksi aktif |
| GET | `/api/collections/:slug` | Detail koleksi + produk |
| GET | `/api/banners` | Banner hero aktif |
| GET | `/api/search?q=` | Alias pencarian (min 2 karakter) |
| GET | `/api/plans` | Plan langganan aktif |
| GET | `/api/products/:slug/releases` | Versi + changelog publik |

**GET /api/products/:slug** (ringkas):

```json
{
  "data": {
    "slug": "template-dashboard-saas",
    "title": "Template Dashboard SaaS",
    "kind": "template",
    "shortDescription": "Dashboard React siap pakai dengan 24 halaman.",
    "price": { "currency": "IDR", "amount": 149000, "compareAtAmount": 249000 },
    "includedInSubscription": true,
    "licenseRequired": false,
    "downloadLimit": 5,
    "salesCount": 1240,
    "coverUrl": "https://cdn...",
    "media": [{ "type": "image", "url": "https://cdn..." }],
    "files": [{ "label": "Figma + React", "sizeBytes": 18400000, "preview": false }],
    "lessons": [],
    "version": "1.3.0",
    "publishedAt": "2026-11-02T10:00:00.000Z"
  }
}
```

Aturan: jangan pernah mengirim `objectKey`; preview file memakai URL publik/CDN terpisah.

## Cart

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/cart` | Cart aktif + item + ringkasan |
| POST | `/api/cart/items` | Tambah produk |
| DELETE | `/api/cart/items/:productId` | Hapus item |
| POST | `/api/cart/coupon` | Terapkan kupon |
| DELETE | `/api/cart/coupon` | Hapus kupon |

```json
// POST /api/cart/items
{ "productId": "prd_01J..." }
```

Response `201`: cart lengkap. Produk duplikat tidak menambah quantity.

## Checkout

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/checkout/quote` | Hitung subtotal/diskon/total tanpa membuat order |
| POST | `/api/checkout/orders` | Buat order satuan + payment |
| POST | `/api/checkout/subscription` | Buat order langganan |

**POST /api/checkout/orders** (header `Idempotency-Key` wajib):

```json
{
  "email": "budi@example.com",
  "name": "Budi Santoso",
  "phone": "081234567890",
  "couponCode": "LAUNCH10",
  "createAccount": false,
  "acceptTerms": true
}
```

```json
// 201
{
  "data": {
    "orderNumber": "TV-261208-A7K2",
    "status": "pending_payment",
    "total": 149000,
    "currency": "IDR",
    "expiresAt": "2026-12-08T04:00:00.000Z",
    "paymentUrl": "https://app.sandbox.midtrans.com/snap/v4/redirection/...",
    "items": [{ "title": "Template Dashboard SaaS", "price": 149000 }]
  }
}
```

Kode: `201` baru, `200` replay, `409 PRICE_CHANGED|COUPON_EXHAUSTED|IDEMPOTENCY_CONFLICT`, `422` validasi, `503 PAYMENT_PROVIDER_UNAVAILABLE` (order tetap ada).

**POST /api/checkout/subscription**

```json
{ "planId": "pln_all_access_monthly", "acceptTerms": true }
```

Wajib login + email verified. Response sama + `kind: "subscription"`.

## Orders (customer)

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/orders/:orderNumber` | Detail order (cookie akses atau `?email=`) |
| POST | `/api/orders/:orderNumber/payment` | Buat/ambil Snap transaction |
| GET | `/api/orders/:orderNumber/downloads` | Grant yang tersedia |
| POST | `/api/orders/:orderNumber/refund` | Ajukan refund |
| GET | `/api/orders/:orderNumber/invoice` | HTML invoice (print) |

Akses guest: cookie `order_access` atau `orderNumber` + email. Rate limit 10/10 menit/IP.

```json
// GET detail (fulfilled)
{
  "data": {
    "orderNumber": "TV-261208-A7K2",
    "status": "fulfilled",
    "email": "b***@example.com",
    "total": 149000,
    "items": [{ "title": "Template Dashboard SaaS", "productSlug": "template-dashboard-saas" }],
    "downloads": [
      { "grantToken": "dwn_...", "fileLabel": "Figma + React", "expiresAt": "2026-12-11T04:00:00.000Z", "maxDownloads": 5, "downloadsUsed": 0 }
    ],
    "licenses": []
  }
}
```

**Catatan:** `grantToken` hanya dikembalikan ke pemilik order (cookie/email), bukan endpoint publik.

## Download

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/download/:token` | Validasi grant, redirect ke R2 signed URL |
| GET | `/api/downloads/:token/status` | Cek sisa unduhan tanpa mengunduh |

- `302` ke signed URL 5 menit.
- `410` jika expired/habis; `403` jika revoked; `404` jika token tidak dikenal.
- Rate limit 10/menit per IP per grant.

## Auth

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Daftar customer |
| POST | `/api/auth/login` | Login customer/admin/support |
| POST | `/api/auth/logout` | Cabut session |
| GET | `/api/auth/me` | User + role |
| POST | `/api/auth/verify-email` | Verifikasi token |
| POST | `/api/auth/resend-verification` | Kirim ulang |
| POST | `/api/auth/forgot-password` | Kirim token |
| POST | `/api/auth/reset-password` | Reset |

```json
// register
{ "name": "Budi", "email": "budi@example.com", "password": "••••••••••••" }
```

Login response menetapkan cookie `tv_session` dan mengembalikan `csrfToken`.

## Account & library

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/account/profile` | Profil |
| PATCH | `/api/account/profile` | Nama/telepon/preferensi |
| PATCH | `/api/account/password` | Ganti password |
| DELETE | `/api/account` | Anonimisasi + logout |
| GET | `/api/account/orders` | Riwayat order |
| GET | `/api/account/library` | Pembelian + langganan + lisensi |
| GET | `/api/account/library/:productId` | Detail entitlement + file |
| POST | `/api/account/library/:productId/download` | Buat grant 10 menit/1 |
| GET | `/api/account/subscription` | Status langganan |
| POST | `/api/account/subscription/cancel` | Cancel at period end |
| GET | `/api/account/licenses` | Daftar license |
| GET | `/api/courses/:slug/lessons/:lessonSlug` | Konten lesson (akses dicek, preview gratis) |
| POST | `/api/courses/:slug/lessons/:lessonSlug/progress` | Tandai lesson selesai (login) |
| POST | `/api/newsletter/subscribe` | Daftar newsletter |
| POST | `/api/newsletter/unsubscribe` | Berhenti |

## License verification

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/licenses/verify` | Verifikasi + aktivasi key |

```json
{ "productSlug": "plugin-seo", "key": "TV-9K2M-7Q4X-AB3C", "instanceId": "site-abc-123" }
```

```json
{ "data": { "valid": true, "status": "active", "activationsUsed": 1, "maxActivations": 3, "expiresAt": null } }
```

Rate limit 30/menit/IP; 10/menit/key.

## Webhooks

| Method | Endpoint | Auth |
|---|---|---|
| POST | `/api/webhooks/midtrans` | Signature SHA512 |
| POST | `/api/webhooks/email` | Secret provider (opsional, untuk bounce) |

Detail di `06`. Balas `200` setelah commit; `401` signature salah; `500` error yang boleh retry.

## Admin auth

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/admin/auth/login` | Login admin/support |
| POST | `/api/admin/auth/logout` | Logout |
| GET | `/api/admin/auth/me` | Profil + role |

## Admin — dashboard & laporan

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/dashboard?from=&to=` | Ringkasan |
| GET | `/api/admin/reports/revenue?from=&to=&groupBy=day|month` | Revenue bruto/net |
| GET | `/api/admin/reports/products?from=&to=` | Penjualan per produk |
| GET | `/api/admin/reports/subscriptions` | Aktif, renewal, MRR |
| GET | `/api/admin/audit-logs?actor=&entityType=&from=&to=&page=` | Audit |
| GET | `/api/admin/email-logs?status=&page=` | Email log |
| POST | `/api/admin/email-logs/:id/retry` | Kirim ulang |

## Admin — produk

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/admin/products` | List/buat |
| GET/PATCH/DELETE | `/api/admin/products/:id` | Detail/ubah/arsip |
| POST | `/api/admin/products/:id/publish` | Publish + validasi |
| POST | `/api/admin/products/:id/duplicate` | Duplikat draft |
| PUT | `/api/admin/products/:id/prices` | Set harga per currency |
| GET/POST | `/api/admin/products/:id/releases` | Rilis |
| PATCH | `/api/admin/releases/:id` | Set default/broken |
| POST | `/api/admin/products/:id/files/presign` | Presigned PUT R2 |
| POST | `/api/admin/products/:id/files` | Commit metadata file |
| DELETE | `/api/admin/files/:id` | Hapus file (jika bukan default) |
| GET/POST | `/api/admin/products/:id/media` | Media |
| DELETE | `/api/admin/media/:id` | Hapus media |
| GET/POST | `/api/admin/products/:id/faq` | FAQ |
| GET/POST | `/api/admin/products/:id/lessons` | Modul/lesson |
| PATCH/DELETE | `/api/admin/lessons/:id` | Ubah/hapus lesson |

**Presign:**

```json
{ "filename": "template.zip", "contentType": "application/zip", "sizeBytes": 18400000 }
```

```json
{ "data": { "uploadUrl": "https://...", "objectKey": "products/prd_.../v1.0.0/...", "expiresAt": "..." } }
```

Setelah upload, klien memanggil commit dengan `objectKey`, `label`, `checksumSha256`; server melakukan HEAD object dan menyimpan metadata.

## Admin — katalog

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/admin/categories` | Kategori |
| PATCH/DELETE | `/api/admin/categories/:id` | Ubah/hapus |
| GET/POST | `/api/admin/tags` | Tag |
| GET/POST | `/api/admin/collections` | Koleksi |
| PATCH/DELETE | `/api/admin/collections/:id` | Ubah/hapus |
| PUT | `/api/admin/collections/:id/products` | Susun produk |
| GET/POST | `/api/admin/banners` | Banner |
| PATCH/DELETE | `/api/admin/banners/:id` | Ubah/hapus |

## Admin — pesanan & refund

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/orders?status=&from=&to=&q=&page=` | Daftar |
| GET | `/api/admin/orders/:id` | Detail + entitlement + email + audit |
| PATCH | `/api/admin/orders/:id` | Ubah email/catatan (alasan wajib) |
| POST | `/api/admin/orders/:id/cancel` | Batalkan pending |
| POST | `/api/admin/orders/:id/resend-email` | Kirim ulang |
| POST | `/api/admin/orders/:id/manual-grant` | Grant manual (alasan wajib) |
| GET | `/api/admin/refunds?status=&page=` | Daftar refund |
| POST | `/api/admin/orders/:id/refunds` | Buat refund |
| PATCH | `/api/admin/refunds/:id` | approve/reject/process |

## Admin — langganan, lisensi, customer

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/subscriptions?status=&page=` | Daftar |
| POST | `/api/admin/subscriptions/:id/extend` | Tambah hari |
| POST | `/api/admin/subscriptions/:id/cancel` | Cancel at period end |
| GET | `/api/admin/licenses?status=&page=` | Daftar key |
| POST | `/api/admin/licenses/:id/revoke` | Revoke |
| GET | `/api/admin/customers?q=&page=` | Daftar |
| GET | `/api/admin/customers/:id` | Detail |
| POST | `/api/admin/customers/:id/anonymize` | Hapus data pribadi |
| GET | `/api/admin/support-messages` | Pesan support |
| PATCH | `/api/admin/support-messages/:id` | Tandai replied/closed |

## Admin — kupon, setting, user

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/admin/coupons` | Kupon |
| PATCH/DELETE | `/api/admin/coupons/:id` | Ubah/nonaktifkan |
| GET/PATCH | `/api/admin/settings` | Setting toko |
| GET/POST | `/api/admin/users` | Admin/support |
| PATCH | `/api/admin/users/:id` | Role/nonaktif |

## Internal

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/internal/jobs/run` | Trigger worker manual (`X-Cron-Secret`), 404 di production |

## Status codes

| Code | Kapan |
|---|---|
| 200 | OK |
| 201 | Dibuat |
| 204 | Logout/hapus tanpa body |
| 400 | JSON rusak |
| 401 | Belum login/signature salah |
| 403 | Role/akses tidak cukup |
| 404 | Tidak ada (juga order lookup gagal) |
| 409 | Konflik: harga, kupon, idempotency, stok digital |
| 410 | Grant download kedaluwarsa/habis |
| 422 | Validasi field |
| 429 | Rate limit |
| 500 | Bug |
| 503 | DB/R2/Midtrans/email tidak tersedia |

## Rate limits

| Endpoint | Limit |
|---|---|
| Login/register | 5/15 menit per IP+email |
| Forgot/reset | 3/15 menit per email |
| Checkout order | 10/10 menit per IP |
| Payment create | 5/menit per order |
| Order lookup | 10/10 menit per IP |
| Download | 10/menit per IP/grant |
| License verify | 30/menit per IP; 10/menit per key |
| Newsletter | 5/jam per IP |
| Admin umum | 300/menit per user |

Rate limit in-memory (satu proses); restart mereset. Cukup untuk satu toko.

## Pagination

`page` default 1, `limit` default 20, maks 100. Filter tanggal `YYYY-MM-DD` lokal. `q` minimal 2 karakter.

## Idempotency

- Checkout: `Idempotency-Key` wajib, disimpan di `Order.idempotencyKey`.
- Payment create: aman diulang; attempt naik hanya jika transaksi lama expired.
- Refund: `Idempotency-Key` disarankan; server menolak refund yang totalnya melebihi payment.
- Webhook: `PaymentEvent.providerEventId`.
