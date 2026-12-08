# 06 — Payments & Subscriptions

## Scope

- **In:** Midtrans Snap untuk order satuan dan invoice langganan; webhook; rekonsiliasi; refund manual; langganan prepaid all-access.
- **Out:** auto-charge kartu, recurring API, dunning, proration, multi-currency payment, pembayaran fisik, payout.

## Midtrans configuration

| Item | Nilai |
|---|---|
| Provider | Midtrans Snap |
| Mode | sandbox saat development, production setelah akun aktif |
| Mata uang | IDR |
| Order ID | `TV-<orderNumber>-<attempt>` contoh `TV-261208-A7K2-1` |
| Amount | `Order.total` (integer rupiah) |
| Expiry | 60 menit, selaras `Order.expiresAt`; konfigurasi Snap **verify during implementation** |
| Metode | semua yang diaktifkan di dashboard (QRIS, VA, e-wallet, kartu) |
| Biaya gateway | ditanggung toko, tidak dibebankan terpisah |

Env: `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_SNAP_BASE_URL` (opsional). Server key tidak pernah ke browser/log.

## Payment state

`PaymentStatus`: `pending`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`.

```mermaid
stateDiagram-v2
    [*] --> pending: order dibuat
    pending --> paid: settlement/capture accept
    pending --> failed: deny/cancel/failure
    pending --> expired: expire / order expired
    paid --> refunded: refund penuh diproses
    paid --> partially_refunded: refund sebagian diproses
```

- `paid` hanya dari webhook valid atau rekonsiliasi, tidak dari halaman `finish`.
- `failed` tidak membatalkan order; pelanggan boleh mencoba lagi selama order belum expired.
- `paid` setelah order expired: `isOrphan = true`, tidak ada fulfillment, refund otomatis `requested`.

## Create transaction

```json
{
  "transaction_details": {
    "order_id": "TV-261208-A7K2-1",
    "gross_amount": 149000
  },
  "item_details": [
    { "id": "prd_01J...", "price": 149000, "quantity": 1, "name": "Template Dashboard SaaS" }
  ],
  "customer_details": {
    "first_name": "Budi",
    "email": "budi@example.com",
    "phone": "081234567890"
  },
  "callbacks": {
    "finish": "https://techverse.example/order/sukses"
  },
  "expiry": { "unit": "minutes", "duration": 60 }
}
```

- `name` dipotong maksimal 50 karakter; `id` maksimal 50.
- `callbacks.finish` memakai `APP_BASE_URL`, bukan header Origin.
- Timeout request 10 detik; **tidak** retry otomatis pembuatan transaksi.
- Jika timeout/gagal: `Payment.pending`, `snapToken` null, order tetap `pending_payment`, UI menawarkan coba lagi.
- Setiap percobaan baru (setelah transaksi lama kedaluwarsa) menaikkan `attempt` dan membuat `order_id` baru; transaksi lama ditandai `expired`.

## Webhook

`POST /api/webhooks/midtrans`:

1. Verifikasi `signature_key = SHA512(order_id + status_code + gross_amount + SERVER_KEY)` dengan `timingSafeEqual`.
2. Cari `Payment` via `providerOrderId`. Tidak ada → 404 + log.
3. `PaymentEvent.providerEventId = transaction_id + ":" + transaction_status + ":" + status_code + ":" + fraud_status` unik. Duplikat → 200 tanpa proses.
4. Bandingkan `gross_amount` numerik dengan `Order.total`; beda → `needsReview`, tidak fulfilled.
5. Mapping:
   - `capture` + `accept` → `paid`
   - `capture` + `challenge` → `pending`, `needsReview`
   - `settlement` → `paid`
   - `pending` → `pending`
   - `deny`/`cancel`/`failure` → `failed`
   - `expire` → `expired`
   - `refund`/`partial_refund` → `refunded`/`partially_refunded` (jika refund via API; MVP manual)
6. Jika `paid`: jalankan fulfillment `05` dalam transaksi yang sama; enqueue email.
7. Commit, lalu balas `200 {"status":"ok"}`; error yang boleh retry → 500.

Aturan:

- Webhook idempoten; pengiriman ulang tidak menggandakan entitlement/email.
- Jangan pernah mempercayai `transaction_status` dari query/body tanpa signature.
- Payload mentah disimpan untuk admin, tidak ditampilkan publik.
- Log tidak memuat server key, nomor kartu, atau payload penuh.

## Reconciliation

Worker setiap 10 menit:

1. Ambil payment `pending` dengan `createdAt < now - 10 menit` dan punya `providerOrderId`.
2. `GET /v2/<order_id>/status` ke Midtrans.
3. Terapkan mapping yang sama lewat fungsi yang sama (bukan kode duplikat).
4. Jika transaksi tidak ditemukan dan `Order.expiresAt` lewat → `expired`.
5. Hasil aneh (amount beda, status tak dikenal) → `needsReview` + alert admin.

## Refund

Refund dicatat terpisah dari payment.

```text
Refund: id, orderId, paymentId, amount, reason, status,
        requestedBy, approvedByUserId, processedByUserId,
        providerRefundId, createdAt, decidedAt, processedAt
```

`RefundStatus`: `requested`, `approved`, `rejected`, `processed`.

Aturan:

1. Hanya untuk payment `paid`; total refund ≤ `Payment.amount`.
2. Refund penuh (`amount = total`) mencabut entitlement, grant, dan lisensi; order `refunded`.
3. Refund sebagian mempertahankan akses; order `partially_refunded`; net revenue dikurangi.
4. Refund biasanya tidak diberikan untuk produk yang sudah diunduh, kecuali file rusak/duplikat/kebijakan admin. Admin wajib mengisi alasan.
5. Eksekusi v1: transfer manual dari rekening toko, lalu admin menandai `processed` + referensi. Tidak memanggil API refund otomatis.
6. Refund penuh otomatis diusulkan untuk: pembayaran orphan, duplikat, chargeback.
7. Chargeback diperlakukan sebagai refund penuh + `needsReview` + revoke akses.
8. Refund konkuren: transaksi `SERIALIZABLE` + hitung ulang total refund di dalam transaksi.

## Subscriptions (All-Access)

### Model

Langganan adalah **prepaid pass**, bukan auto-renew:

- Pelanggan membayar periode 30 hari atau 365 hari.
- Akses aktif sampai `currentPeriodEnd + graceDays` (default 3 hari).
- Perpanjangan = invoice baru, dibayar manual via Snap.
- Tidak ada penarikan kartu otomatis di v1.
- Tidak ada proration, upgrade, atau downgrade di tengah periode; pelanggan dapat memilih plan lain saat perpanjangan.

### Entities

- `SubscriptionPlan`: nama, slug, interval (`monthly|yearly`), harga IDR, benefit, `isActive`.
- `Subscription`: `userId`, `planId`, `status`, `currentPeriodStart`, `currentPeriodEnd`, `cancelAtPeriodEnd`, `cancelledAt`, `startedAt`, `createdAt`.
- `Order.kind = subscription`, `subscriptionId` diisi setelah aktivasi.
- Invoice langganan adalah `Order` biasa dengan satu item plan.

`SubscriptionStatus`: `active`, `expired`, `cancelled`.

- `active`: now < periodEnd (label UI "segera berakhir" dihitung saat H-3, bukan status database).
- `expired`: now > periodEnd + grace.
- `cancelled`: `cancelAtPeriodEnd = true`; akses tetap sampai periodEnd, lalu `expired`.

### Purchase and renewal

1. Login wajib.
2. `POST /api/checkout/subscription` dengan `planId`; membuat order `pending_payment` + payment.
3. Webhook paid:
   - jika belum ada subscription → buat `active`, periodStart now, periodEnd now + interval;
   - jika ada subscription `expired`/`cancelled` → reaktivasi, periodStart now;
   - jika ada `active` → perpanjangan: `periodEnd = max(now, periodEnd) + interval`;
   - simpan `Order.subscriptionId`;
   - email "langganan aktif".
4. Tidak ada entitlement per produk untuk langganan; akses dihitung saat request.
5. Reminder H-3 dan H-1 via email (job idempoten per periode).
6. Jika tidak diperpanjang: worker menandai `expired` setelah `periodEnd + graceDays`; email "langganan berakhir".

### Access rule

```text
canAccessSubscription(product):
  subscription = subscription milik user dengan status IN ('active','cancelled')
  AND now <= periodEnd + grace
  AND product.includedInSubscription = true
  AND product.status = published (atau archived tapi tetap diizinkan? -> published only untuk katalog; akses produk yang diarsipkan setelah pembelian tetap)
```

Untuk produk yang diarsipkan setelah pelanggan mulai berlangganan: akses tetap sampai periode berakhir, tetapi tidak tampil di katalog publik. Keputusan: tampil di library dengan label "Diarsipkan", bisa diunduh.

### Cancellation

- `POST /api/account/subscription/cancel`: set `cancelAtPeriodEnd = true`, `cancelledAt = now`, `status = cancelled`.
- Tidak mengubah akses sampai periodEnd.
- Tidak ada refund periode berjalan otomatis.
- Admin dapat memperpanjang manual (`POST /api/admin/subscriptions/:id/extend`) dengan jumlah hari + alasan + audit.

### Example plans (ilustrasi, bukan harga final)

| Plan | Interval | Harga | Benefit |
|---|---|---|---|
| All-Access Monthly | 30 hari | Rp99.000 | Semua produk included, update, lisensi standar |
| All-Access Yearly | 365 hari | Rp899.000 | Sama + 2 bulan gratis |

Harga final ditentukan user; seed hanya contoh.

## Emails and notifications

| Event | Email | Waktu |
|---|---|---|
| Order fulfilled | Receipt + download link | Segera |
| Refund processed | Pemberitahuan refund | Segera |
| Subscription active | Konfirmasi + tanggal akhir | Segera |
| Subscription H-3 | Reminder perpanjangan | 09:00 |
| Subscription H-1 | Reminder terakhir | 09:00 |
| Subscription expired | Akses berhenti | Setelah grace |
| License revoked | Pemberitahuan | Saat refund/revoke |
| Email verification / reset | Token | Saat diminta |

Semua email memakai template HTML sederhana, teks Indonesia, tautan absolut, dan unsubscribe untuk newsletter (bukan email transaksional).

## Security and limits

- Signature wajib; amount wajib cocok.
- Rate limit pembuatan payment 5/menit per order.
- Jangan menyimpan data kartu; Snap menangani.
- Refund manual hanya admin; support tidak boleh.
- Semua aksi uang masuk ke audit log.
- Rekonsiliasi harian: bandingkan `Payment.paid` dengan mutasi Midtrans; selisih masuk "Perlu Ditinjau".

## Failure handling

| Kejadian | Dampak | Mitigasi |
|---|---|---|
| Snap down | Tidak bisa bayar | Order tetap, tombol coba lagi, support |
| Webhook tidak datang | Order pending | Rekonsiliasi 10 menit |
| Webhook ganda | Entitlement dobel | PaymentEvent unik + cek order |
| Amount beda | Pembayaran tidak sah | Tolak, needsReview |
| Paid setelah expired | Uang masuk tanpa akses | Orphan + refund requested |
| Refund dobel | Uang keluar berlebih | Validasi total dalam transaksi |
| Langganan tidak diperpanjang | Akses berhenti | Reminder H-3/H-1 + grace 3 hari |
| Email reminder gagal | Pelanggan tidak tahu | Job retry + admin lihat |

## Testing checklist

- [ ] Checkout satuan membuat order + payment + Snap dengan amount benar.
- [ ] Webhook valid memenuhi order tepat sekali.
- [ ] Webhook duplikat tidak menggandakan entitlement/email.
- [ ] Signature salah 401; amount beda ditolak.
- [ ] Orphan payment menghasilkan refund requested tanpa akses.
- [ ] Refund penuh mencabut grant + license; sebagian tidak.
- [ ] Refund total > payment ditolak.
- [ ] Langganan aktif memberi akses ke produk included, bukan yang dikecualikan.
- [ ] Perpanjangan menambah dari periodEnd lama, bukan dari now, jika masih aktif.
- [ ] Expiry setelah grace mencabut akses.
- [ ] Cancel at period end tetap memberi akses sampai akhir.
- [ ] Reminder H-3/H-1 hanya sekali per periode.
