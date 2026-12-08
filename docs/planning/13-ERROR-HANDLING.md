# 13 — Error Handling

## Principles

1. Satu kode = satu arti, dipakai konsisten di API, UI, dan log.
2. Pengguna melihat kalimat yang bisa ditindaklanjuti; detail teknis hanya di log.
3. Jangan kehilangan input: form gagal tetap menyimpan isian.
4. Kegagalan email/storage tidak mencabut entitlement yang sudah sah.
5. Retry hanya untuk operasi idempoten; pembuatan order/payment memakai idempotency key.

## Categories

| Category | Contoh | HTTP | Retryable |
|---|---|---|---|
| Validation | email salah, kupon format salah | 422 | Perbaiki input |
| Auth | belum login, session habis | 401 | Login ulang |
| Authorization | support buka refund | 403 | Tidak |
| Not found | produk/order tidak ada | 404 | Tidak |
| Conflict | harga berubah, kupon habis, grant habis | 409/410 | Pilih alternatif |
| Rate limit | terlalu banyak percobaan | 429 | Tunggu |
| Provider | Midtrans/R2/email down | 503 | Ya |
| Internal | bug | 500 | Ya |

## Error code catalog

| Code | HTTP | Arti | Aksi UI |
|---|---|---|---|
| `VALIDATION_ERROR` | 422 | Field tidak valid | Pesan per field |
| `INVALID_CREDENTIALS` | 401 | Email/password salah | Pesan generik |
| `UNAUTHORIZED` | 401 | Session tidak ada | Redirect login |
| `FORBIDDEN` | 403 | Role tidak cukup | Halaman 403 |
| `NOT_FOUND` | 404 | Resource tidak ada | Halaman 404 |
| `PRODUCT_NOT_AVAILABLE` | 409 | Produk draft/arsip/tanpa file | Kembali ke katalog |
| `CART_EMPTY` | 409 | Cart kosong | CTA katalog |
| `PRICE_CHANGED` | 409 | Harga berubah saat checkout | Tampilkan total baru, minta konfirmasi |
| `COUPON_INVALID` | 422 | Kode tidak ada/nonaktif | Hapus kupon |
| `COUPON_EXHAUSTED` | 409 | Kuota habis | Hapus kupon, total baru |
| `IDEMPOTENCY_CONFLICT` | 409 | Key sama, body beda | Buat checkout baru |
| `ORDER_EXPIRED` | 409 | Lewat 60 menit | CTA beli ulang |
| `ORDER_ALREADY_FULFILLED` | 200 | Sudah diproses | Tampilkan akses |
| `PAYMENT_NOT_FOUND` | 404 | Payment tidak ada | Kembali ke order |
| `PAYMENT_AMOUNT_MISMATCH` | 409 | Nominal beda | Tidak ada akses; alert admin |
| `PAYMENT_PROVIDER_UNAVAILABLE` | 503 | Midtrans gagal | Coba lagi + support |
| `PAYMENT_ALREADY_PROCESSED` | 200 | Event duplikat | Tidak ada aksi |
| `DOWNLOAD_EXPIRED` | 410 | Grant lewat TTL | Minta tautan baru |
| `DOWNLOAD_LIMIT_REACHED` | 410 | Batas unduhan habis | Minta tautan baru |
| `DOWNLOAD_REVOKED` | 403 | Grant dicabut | Hubungi support |
| `ENTITLEMENT_REVOKED` | 403 | Akses dicabut (refund) | Tampilkan status |
| `LICENSE_INVALID` | 200 | Key salah | Pesan valid:false |
| `LICENSE_REVOKED` | 200 | Key dicabut | Pesan valid:false |
| `LICENSE_ACTIVATION_LIMIT` | 200 | Aktivasi penuh | Pesan valid:false |
| `SUBSCRIPTION_REQUIRED` | 403 | Konten khusus langganan | CTA All-Access |
| `SUBSCRIPTION_EXPIRED` | 403 | Langganan berakhir | CTA perpanjang |
| `REFUND_EXCEEDS_PAYMENT` | 409 | Refund > payment | Tampilkan sisa |
| `REFUND_NOT_ALLOWED` | 409 | Status tidak bisa refund | Jelaskan kebijakan |
| `FILE_UPLOAD_INVALID` | 422 | MIME/ukuran salah | Upload ulang |
| `STORAGE_UNAVAILABLE` | 503 | R2 gagal | Coba lagi |
| `EMAIL_DELIVERY_FAILED` | 503 | Email gagal | Tampilkan link manual |
| `RATE_LIMITED` | 429 | Batas percobaan | Tampilkan waktu tunggu |
| `DATABASE_BUSY` | 503 | Lock/deadlock | Retry |
| `INTERNAL_ERROR` | 500 | Bug | Halaman error + requestId |

Katalog ini tertutup untuk MVP; menambah kode berarti memperbarui `11`, `13`, dan UI mapping.

## UI behavior

| Situasi | Perilaku |
|---|---|
| Validasi | Fokus field pertama, pesan di bawah field, tombol aktif kembali |
| Harga berubah | Modal "Harga diperbarui" dengan total baru; pelanggan konfirmasi ulang |
| Kupon habis | Hapus kupon otomatis, tampilkan total tanpa diskon |
| Order expired saat bayar | Modal "Waktu habis" + CTA beli ulang; cart tidak otomatis dibuat |
| Pembayaran sukses tapi email gagal | Halaman sukses tetap menampilkan tombol unduh; banner "Email tertunda" |
| Download expired | Halaman "Tautan kedaluwarsa" + login/library |
| Akses dicabut | Halaman status order/library dengan alasan |
| Langganan habis | Library menampilkan CTA perpanjang; file lama tetap terlihat |
| R2 down saat unduh | "Unduhan sedang gangguan" + coba lagi |
| 500 | Halaman error + requestId + tombol kembali |
| Rate limit | Nonaktifkan tombol, tampilkan waktu |

- Jangan memakai `alert()`.
- Jangan menampilkan stack trace, SQL, objectKey, atau raw provider error.
- Toast maksimal satu; error yang butuh keputusan memakai panel/modal.

## Logging

JSON Pino:

```json
{
  "level": "error",
  "time": "2026-12-08T03:00:00.000Z",
  "requestId": "req_01J...",
  "route": "POST /api/checkout/orders",
  "code": "COUPON_EXHAUSTED",
  "orderNumber": "TV-261208-A7K2",
  "durationMs": 84,
  "msg": "checkout rejected"
}
```

Level: `info` request/status/job, `warn` retry/validasi berulang/signature salah, `error` 5xx/webhook gagal/refund gagal/DB error.

Larangan: password, token, cookie, server key, raw payload kartu, email lengkap (pakai redaksi), objectKey.

## Retry and backoff

| Operasi | Retry | Backoff |
|---|---|---|
| GET frontend | 2× | 500ms, 1.5s |
| POST checkout | Tidak otomatis | Idempotency key |
| Create Snap | Tidak | Attempt baru hanya setelah expired |
| Webhook | Dari provider | — |
| Email | 3× | 1m, 5m, 15m |
| Reconcile Midtrans | 3× | 10s, 30s, 60s |
| R2 presign | 1× | 300ms |
| DB deadlock | 3× | 50ms, 150ms, 400ms |

## Circuit breaker

- 5 kegagalan Midtrans berturut-turut dalam 60 detik → stop create 5 menit, `PAYMENT_PROVIDER_UNAVAILABLE`.
- 10 kegagalan email berturut-turut → pause email 10 menit; entitlement tetap.
- 5 kegagalan R2 berturut-turut → tampilkan banner admin; unduhan gagal 503.
- State in-memory; restart mereset.

## Observability

- `/api/health` cek DB + storage (HEAD bucket) + worker heartbeat (`Setting`/`Job` terakhir).
- Alert: health gagal 3×, orphan payment baru, email failed > 10/jam, R2 error, disk > 80%, backup gagal.
- Dashboard "Perlu tindakan" membaca data, bukan alert.
- Log rotate 14 hari.

## User-facing copy

- Kupon: "Kupon ini sudah tidak berlaku. Total sudah diperbarui."
- Harga: "Harga produk baru saja berubah. Cek total terbaru sebelum bayar."
- Expired: "Waktu pembayaran habis. Produk belum dibeli."
- Download: "Tautan unduhan ini sudah kedaluwarsa. Buka library untuk membuat tautan baru."
- Refund: "Akses produk ini sudah berakhir karena refund diproses."
- 500: "Terjadi kesalahan. Coba lagi sebentar. Kode: req_…"

## Acceptance

- [ ] Setiap kode di katalog punya test atau bukti manual.
- [ ] Error validasi tidak mengosongkan form.
- [ ] Order expired saat bayar menampilkan CTA jelas, bukan error mentah.
- [ ] Email gagal tidak menghilangkan tombol unduh.
- [ ] 5xx punya requestId dan tercatat.
- [ ] Log tidak memuat PII/secret.
- [ ] Retry email berhenti setelah 3× dan terlihat di admin.
