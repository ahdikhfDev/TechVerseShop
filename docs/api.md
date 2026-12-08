# API Reference

Semua endpoint publik mengembalikan JSON dengan amplop:

```json
{ "data": { }, "meta": { "page": 1, "limit": 12, "total": 14, "totalPages": 2 } }
```

Error:

```json
{
  "error": {
    "code": "COUPON_INVALID",
    "message": "Kupon ini tidak berlaku.",
    "details": [{ "field": "code", "message": "..." }],
    "requestId": "req_..."
  }
}
```

Header respons selalu menyertakan `X-Request-Id`.

## Autentikasi & keamanan

- Session: cookie `tv_session` (HttpOnly). CSRF: cookie `tv_csrf` + header `x-csrf-token` untuk mutasi saat login.
- Guest cart: cookie `tv_cart`.
- Order access: cookie `tv_order_access` (HMAC, 7 hari).
- Mutasi browser memeriksa `Origin` terhadap `APP_BASE_URL`; request tanpa Origin (webhook/curl) diizinkan lalu dilindungi signature/auth.
- Rate limit in-memory per IP/aksi.
- Idempotency checkout: body `idempotencyKey` (min. 8 karakter) unik per order.

## Auth

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | publik | Buat akun, kirim verifikasi, auto login |
| POST | `/api/auth/login` | publik | Login; set session + CSRF |
| POST | `/api/auth/logout` | sesi | Hapus session |
| POST | `/api/auth/forgot` | publik | Kirim tautan reset (selalu 200) |
| POST | `/api/auth/reset` | publik | Reset password dengan token |
| POST | `/api/auth/resend-verification` | sesi | Kirim ulang verifikasi (rate limited) |

## Cart

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| GET | `/api/cart` | tamu/sesi | Serialized cart + totals |
| POST | `/api/cart` | tamu/sesi | `{ productId }` tambah item |
| DELETE | `/api/cart/items/:productId` | tamu/sesi | Hapus item |
| POST | `/api/cart/coupon` | tamu/sesi | `{ code }` terapkan kupon |
| DELETE | `/api/cart/coupon` | tamu/sesi | Hapus kupon |

## Checkout & pesanan

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/checkout` | tamu/sesi | Buat order produk; body lihat `checkoutSchema` |
| POST | `/api/checkout/subscription` | sesi + verified | `{ planId, acceptTerms, idempotencyKey }` |
| POST | `/api/orders/:orderNumber/access` | publik | `{ email }` → cookie akses pesanan |
| POST | `/api/orders/:orderNumber/simulate-payment` | pemilik akses | Demo: tandai lunas & fulfillment |
| POST | `/api/orders/:orderNumber/retry-payment` | pemilik akses | Buat ulang Snap (maks. 3 attempt) |
| POST | `/api/orders/:orderNumber/download` | pemilik akses | `{ productId }` → grant URL dari order |
| POST | `/api/library/download` | sesi | `{ productId }` → grant URL library |
| POST | `/api/lesson-progress` | sesi | `{ lessonId, completed }` |

Contoh checkout:

```bash
curl -X POST http://localhost:3001/api/checkout \
  -H "Content-Type: application/json" \
  -H "Cookie: tv_cart=<cart-cookie>" \
  -d '{
    "email": "rani@example.com",
    "name": "Rani",
    "phone": "08123456789",
    "couponCode": "LAUNCH25",
    "acceptTerms": true,
    "idempotencyKey": "checkout-2026-0001"
  }'
```

## Pembayaran

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/payments/midtrans/webhook` | signature | Notifikasi Midtrans |

Payload wajib memuat `order_id`, `status_code`, `gross_amount`, `signature_key`, `transaction_status`. Signature = SHA-512 dari `order_id + status_code + gross_amount + server_key`. Event idempotent berdasarkan `providerEventId`.

## Katalog & publik

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/licenses/verify` | publik (rate limit) | `{ productSlug, key, instanceId }` |
| POST | `/api/newsletter` | publik | `{ email, source? }` |
| DELETE | `/api/newsletter?email=` | publik | Unsubscribe |
| POST | `/api/contact` | publik (rate limit) | Kirim pesan support |
| GET | `/api/health` | publik | Status DB + provider mode |
| GET | `/api/download/:token` | token grant | Unduh file (consume 1 kuota, redirect) |
| GET | `/api/storage/local?key=&expires=&signature=` | signature | Stream file lokal |

## Admin

Semua route admin memerlukan session staff. Mutasi multipart memakai CSRF header seperti biasa.

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/admin/upload` | admin/support | Multipart: `productId`, `file`, `label`, `version`, `isDefault` |
| GET | `/api/admin/emails/:id/preview` | staff | HTML email dari `email_logs` (sandbox CSP) |
| GET | `/api/admin/reports/export?days=30` | staff | CSV pesanan |

## Worker

| Method | Path | Auth | Fungsi |
| --- | --- | --- | --- |
| GET/POST | `/api/worker/tick` | `Authorization: Bearer $CRON_SECRET` atau `?secret=` | Jalankan job, expire order/langganan, rekonsiliasi |

## Kode error utama

`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `PRODUCT_NOT_AVAILABLE`, `CART_EMPTY`, `PRICE_CHANGED`, `COUPON_INVALID`, `COUPON_EXHAUSTED`, `IDEMPOTENCY_CONFLICT`, `ORDER_EXPIRED`, `PAYMENT_PROVIDER_UNAVAILABLE`, `DOWNLOAD_EXPIRED`, `DOWNLOAD_LIMIT_REACHED`, `ENTITLEMENT_REVOKED`, `LICENSE_INVALID`, `LICENSE_REVOKED`, `LICENSE_ACTIVATION_LIMIT`, `SUBSCRIPTION_REQUIRED`, `SUBSCRIPTION_EXPIRED`, `REFUND_EXCEEDS_PAYMENT`, `FILE_UPLOAD_INVALID`, `RATE_LIMITED`, `INTERNAL_ERROR`.

Daftar lengkap + pesan Bahasa Indonesia: `src/lib/errors.ts`.
