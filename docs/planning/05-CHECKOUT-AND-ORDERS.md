# 05 — Checkout & Orders

## Cart

- Cart disimpan di server (`Cart`), bukan hanya localStorage.
- Identitas: `userId` jika login, atau `sessionId` acak di cookie HttpOnly `cart_id` (30 hari).
- Saat login, cart guest digabung ke cart user: item yang sama digabung (quantity tetap 1), item baru dipindah, cart guest dihapus.
- Produk digital: `quantity` selalu 1. Menambah produk yang sama tidak menambah baris.
- Cart menolak produk `draft`/`archived`, produk yang belum punya file valid, dan produk yang harganya tidak tersedia.
- Harga di cart adalah snapshot untuk tampilan; harga final dihitung ulang saat checkout.
- Cart kedaluwarsa setelah 30 hari tanpa aktivitas.

## Checkout fields

| Field | Wajib | Aturan |
|---|---|---|
| Email | ya | format valid, maks 120, lowercase; dipakai untuk receipt + akses |
| Nama | ya | 2–80 karakter |
| Telepon | tidak | format Indonesia/internasional, maks 20 |
| Kupon | tidak | divalidasi server |
| Setuju syarat + lisensi | ya | checkbox terpisah? Satu checkbox dengan tautan ke syarat dan lisensi |
| Buat akun | tidak | checkbox; password minimal 12 karakter jika dicentang |

- Checkout **tidak** meminta alamat, ongkir, atau metode pengiriman.
- Guest checkout diizinkan untuk pembelian satuan; langganan wajib login.
- Jika email sudah terdaftar, checkout tetap boleh sebagai guest; sistem tidak membuat akun kedua, dan menawarkan login sesudahnya.
- Checkout course menampilkan peringatan bahwa progress belajar memerlukan akun.

## Calculation order

```text
subtotal = sum(item.price)                 // integer rupiah
discount = coupon ? hitung(subtotal) : 0   // tidak boleh > subtotal
total = subtotal - discount
```

- Tidak ada pajak, ongkir, biaya layanan, atau pembulatan di MVP.
- Diskon kupon `percent`: `floor(subtotal * value / 100)`; `fixed`: `min(value, subtotal)`.
- `total` minimal Rp1. Jika total 0 (kupon 100%), order tetap dibuat dengan `Payment` status `paid` tanpa Midtrans, lalu langsung fulfilled; ini hanya untuk kupon internal, bukan alur publik normal.
- Diskon dialokasikan proporsional ke setiap `OrderItem` (pembulatan sisa ke item terakhir) agar laporan per produk konsisten; `Order.discountTotal` tetap total diskon.
- Semua nominal integer; tidak ada float.

## Coupons

| Aturan | Detail |
|---|---|
| Kode | uppercase, 4–24 karakter, unik |
| Tipe | `percent` (1–100) atau `fixed` (≥ 1000) |
| Minimal belanja | opsional |
| Maksimal penggunaan | total dan/atau per pelanggan (MVP: total) |
| Periode | `startsAt`, `endsAt` |
| Scope | semua produk, satu produk, atau satu kategori |
| Status | aktif/nonaktif; tidak bisa dipakai setelah `endsAt` |
| Kombinasi | satu kupon per order; tidak ada stacking |

Kupon dihitung ulang di dalam transaksi checkout. Jika kuota habis atau harga berubah, checkout gagal `COUPON_EXHAUSTED`/`PRICE_CHANGED` dan pelanggan melihat total baru sebelum membayar.

## Order creation

`POST /api/checkout/orders` (header `Idempotency-Key` wajib):

1. Muat cart dan validasi kepemilikan.
2. Validasi ulang setiap produk: publish, harga ada, file utama ada (kecuali bundle/course).
3. Validasi kupon dan hitung total.
4. Dalam satu transaksi:
   - buat `Order` (`pending_payment`, `expiresAt = now + 60 menit`);
   - buat `OrderItem` snapshot (judul, kind, harga, `licenseRequired`, `includedInSubscription`); untuk order langganan, item memakai `itemType = plan` dan `planId`, bukan `productId`;
   - buat `Payment` (`pending`, `providerOrderId = TV-<orderNumber>-1`);
   - increment `Coupon.usedCount` dan buat `CouponRedemption`;
   - kosongkan cart.
5. Panggil Midtrans Snap. Jika berhasil, simpan token/redirect. Jika gagal, order tetap ada dan response menyertakan `paymentUrl: null`.
6. Response: `orderNumber`, `total`, `expiresAt`, `paymentUrl`, `items`.

`orderNumber` format `TV-YYMMDD-XXXX` (acak 4 karakter alfanumerik, tanpa `0O1I`), unik.

**Idempotensi:** `Order.idempotencyKey` unik. Request ulang mengembalikan order yang sama (200), bukan order baru. Jika body berbeda dengan key sama → 409 `IDEMPOTENCY_CONFLICT`.

## Order state machine

```mermaid
stateDiagram-v2
    [*] --> pending_payment: checkout dibuat
    pending_payment --> fulfilled: webhook paid / rekonsiliasi
    pending_payment --> expired: 60 menit
    pending_payment --> cancelled: pelanggan/admin batal
    fulfilled --> refunded: refund penuh
    fulfilled --> partially_refunded: refund sebagian
    expired --> [*]
    cancelled --> [*]
    refunded --> [*]
    partially_refunded --> [*]
```

Enum `OrderStatus`: `pending_payment`, `fulfilled`, `cancelled`, `expired`, `refunded`, `partially_refunded`.

Catatan:

- `paid` bukan status order terpisah; pembayaran dicatat di `Payment.status`, lalu order langsung `fulfilled` dalam transaksi yang sama. Ini mencegah order "paid tetapi tidak punya akses".
- `fulfilled` berarti entitlement sudah dibuat. Email boleh menyusul lewat job.
- Order `expired`/`cancelled` tidak punya entitlement aktif.
- Order `refunded` mencabut akses; `partially_refunded` tidak.
- Tidak ada status `shipped`/`delivered`.

## Fulfillment

Dipicu oleh webhook `settlement`/`capture` valid atau rekonsiliasi. Langkah dalam satu transaksi:

1. Kunci order (`SELECT ... FOR UPDATE`) dan pastikan masih `pending_payment`; jika sudah final, hentikan (idempoten).
2. Verifikasi `Payment.amount == Order.total`.
3. Set `Payment.paid`, `paidAt`; set `Order.fulfilled`, `fulfilledAt`.
4. Untuk setiap item:
   - buat `Entitlement` (`sourceType = purchase`, `userId` nullable, `email` order);
   - buat `DownloadGrant` (token acak 32 byte, hash disimpan, `expiresAt = now + 72 jam`, `maxDownloads = product.downloadLimit` default 5);
   - jika `licenseRequired`, buat `LicenseKey` unik;
   - jika bundle, buat entitlement untuk produk included.
5. Tambah `Product.salesCount` (atau hitung dari order; MVP increment).
6. Enqueue email `order_receipt` dan `download_ready`.
7. Audit log `order.fulfilled`.

Fulfillment **tidak** menunggu email. Jika email gagal, akses tetap ada dan halaman sukses tetap menampilkan tombol unduh.

## Guest order access

- Setelah checkout, server menetapkan cookie `order_access` (HttpOnly, 7 hari) berisi orderNumber + tanda tangan.
- Halaman `/order/<orderNumber>` memerlukan cookie atau input orderNumber + email.
- Rate limit: 10 percobaan / 10 menit per IP.
- Cookie tidak memberi akses ke order lain; setiap request memverifikasi orderNumber + signature.
- Email receipt juga berisi tautan order + download grant.

## Account claim

- Saat register dengan email yang sama dengan order guest, sistem mengaitkan order `userId = null` → user.
- Entitlement ikut dikaitkan; grant lama tetap valid.
- Jika ada lebih dari satu order dengan email itu, semua diklaim.
- Klaim hanya sekali; email harus terverifikasi.
- Jangan mengklaim order yang sudah direfund/dicabut.

## Invoices and receipts

- Halaman invoice HTML di `/order/<orderNumber>/invoice`, bisa dicetak (print CSS). Tidak ada PDF server-side di MVP.
- Isi: nomor order, tanggal, nama/email, item, diskon, total, status pembayaran, catatan "produk digital, tidak ada pengiriman".
- Nomor pajak/PPN tidak ditampilkan karena belum ada keputusan pajak.
- Email receipt memuat ringkasan + tautan invoice + tautan unduhan.

## Manual grant (support)

Admin dapat memberi akses tanpa pembayaran untuk kasus:

- pembayaran berhasil tetapi fulfillment gagal;
- kompensasi/dukungan;
- migrasi dari toko lama.

Aksi `POST /api/admin/orders/:id/manual-grant` membuat entitlement + grant + license (jika perlu), dengan `reason` wajib dan audit log. Tidak membuat order baru; jika belum ada order, admin membuat order manual bertanda `source = manual` dan status `fulfilled` tanpa payment.

## Edge cases

| Kasus | Perilaku |
|---|---|
| Produk diarsipkan setelah order | Order dan entitlement lama tetap valid; file tetap tersedia |
| Harga berubah saat checkout | Server memakai harga terbaru; jika berbeda dari cart, response `PRICE_CHANGED` dengan total baru |
| Kupon habis di tengah checkout | Gagal 409; pelanggan bisa checkout tanpa kupon |
| Pembayaran setelah order expired | Orphan; refund otomatis requested; tanpa entitlement |
| Dua checkout identik bersamaan | Idempotency key mencegah order ganda |
| Order dengan total 0 | Langsung fulfilled; tidak ada Snap |
| Guest kehilangan cookie | Akses via orderNumber + email |
| Email typo | Pelanggan tidak bisa klaim; admin dapat memperbaiki email dengan audit log |
| Refund sebagian | Akses tetap; status `partially_refunded` |
| Refund penuh | Akses dan lisensi dicabut |
| Bundle berisi produk yang diarsipkan | Pembelian baru ditolak; entitlemen lama tetap |

## Invariants

1. Order `fulfilled` selalu punya minimal satu `Entitlement` aktif (kecuali total 0 yang gagal di tengah, harus dirollback).
2. Total order = subtotal − diskon; tidak negatif.
3. Tidak ada dua order dengan `orderNumber` atau `idempotencyKey` sama.
4. `Payment.amount` selalu sama dengan `Order.total` untuk pembayaran yang diterima.
5. Order `refunded` tidak punya `DownloadGrant` aktif.
6. Order `partially_refunded` masih punya entitlement aktif.
7. Setiap perubahan status order tercatat di audit log (sistem atau admin).
