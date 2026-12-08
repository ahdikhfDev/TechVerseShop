# 03 — Application Flow

Waktu server UTC; tampilan `Asia/Jakarta`. Harga integer rupiah. "Akses" berarti entitlement yang valid, bukan sekadar halaman yang terbuka.

## First launch (setup toko)

1. Developer menjalankan migrasi + seed.
2. Seed membuat: admin dari env, 6 kategori, 2 plan langganan contoh, 1 banner hero, 1 koleksi, setting toko default.
3. Seed **tidak** membuat produk palsu di production; data contoh hanya di development.
4. Admin login → **Pengaturan**: nama toko, email support, domain, teks lisensi, batas unduhan.
5. Admin membuat produk pertama → upload file → preview → harga → publish.
6. Admin membuka storefront dan memastikan produk muncul, preview terbuka, dan checkout bisa dibuat.
7. Admin menguji pembelian nominal terkecil di Midtrans sandbox dan memastikan email + unduhan bekerja.

**Selesai bila:** satu produk nyata bisa dibeli end-to-end tanpa bantuan developer.

## Main flow — beli produk satuan

```mermaid
sequenceDiagram
    actor C as Pelanggan
    participant W as Storefront
    participant A as API
    participant DB as PostgreSQL
    participant M as Midtrans
    participant R2 as R2
    participant E as Email

    C->>W: buka produk
    W->>A: GET /api/products/:slug
    A-->>W: detail + preview
    C->>W: tambah ke keranjang
    W->>A: POST /api/cart/items
    A->>DB: cart + item
    C->>W: checkout (email, nama, kupon)
    W->>A: POST /api/checkout/orders (Idempotency-Key)
    A->>DB: BEGIN; validasi harga, stok digital, kupon
    A->>DB: INSERT order pending_payment + items + payment
    A->>DB: COMMIT
    A->>M: create Snap (total)
    M-->>A: token + redirect_url
    A-->>W: orderNumber + redirect_url
    C->>M: bayar
    M->>A: POST /api/webhooks/midtrans
    A->>DB: verifikasi signature, order, amount
    A->>DB: payment paid; order fulfilled
    A->>DB: entitlement + download grant + license (jika software)
    A->>E: enqueue receipt + download email
    A-->>M: 200
    C->>W: kembali ke /order/sukses
    W->>A: GET order + grants (cookie akses)
    C->>A: GET /download/:token
    A->>R2: presigned GET 5 menit
    A-->>C: 302 ke R2
```

Langkah rinci:

1. Pelanggan membuka halaman produk; API mengembalikan detail, media, file publik (preview), harga, dan status.
2. Tambah ke keranjang: server membuat/menemukan `Cart` berdasarkan cookie `cart_id` atau user. Quantity digital selalu 1; menambah produk yang sama tidak menambah quantity, hanya memastikan ada satu baris.
3. Kupon divalidasi di server saat diterapkan dan dihitung ulang saat checkout.
4. Checkout meminta email (wajib), nama (wajib), telepon (opsional), persetujuan syarat + lisensi.
5. `POST /api/checkout/orders` dengan `Idempotency-Key`:
   - memuat ulang cart, harga produk, status publish, dan kupon;
   - menghitung subtotal, diskon, total (tanpa ongkir/pajak);
   - membuat `Order` (`pending_payment`), `OrderItem`, dan `Payment` (`pending`) dalam satu transaksi;
   - mengosongkan cart setelah commit.
6. Server membuat Snap dengan `order_id = TV-<orderNumber>-1` dan `gross_amount = total`. Jika Midtrans gagal, order tetap ada dengan tombol coba bayar; cart tidak dikembalikan otomatis.
7. Pelanggan membayar. Webhook terverifikasi mengubah `Payment` → `paid` dan `Order` → `fulfilled` (dalam transaksi yang sama):
   - membuat `Entitlement` per item;
   - membuat `DownloadGrant` untuk email (72 jam, maksimal 5 unduhan);
   - membuat `LicenseKey` bila produk `licenseRequired`;
   - enqueue email receipt + download.
8. Halaman sukses menampilkan tombol unduh. Token juga dikirim via email.
9. Pelanggan dapat membuat akun dengan email yang sama; pembelian otomatis diklaim ke akun (`Customer` claim) dan muncul di library.

**Aturan:** status `fulfilled` tidak pernah diberikan dari browser; hanya webhook valid, admin, atau rekonsiliasi.

## Flow — pembayaran pending, gagal, kedaluwarsa

1. Order `pending_payment` berlaku 60 menit (`expiresAt`).
2. Halaman pembayaran menampilkan countdown dan tombol buka Snap ulang dengan transaksi yang sama (attempt tidak berubah selama belum expired).
3. `pending` dari Midtrans tidak mengubah status; pelanggan boleh membayar selama order belum expired.
4. `deny`/`cancel`/`failure` → `Payment.failed`; order tetap `pending_payment` sampai pelanggan mencoba lagi atau waktu habis.
5. Worker mengecek order `pending_payment` yang `expiresAt <= now` setiap menit → `Order.expired`, `Payment.expired`.
6. Pembayaran masuk setelah order expired:
   - `Payment` tetap dicatat `paid` dengan `isOrphan = true`;
   - `Refund` otomatis dibuat `requested`;
   - **tidak** ada entitlement yang diberikan;
   - admin mendapat item "Perlu tindakan".
7. Pembayaran ganda untuk order yang sama: transaksi kedua `isDuplicate = true`, tidak menambah total, refund manual.

## Flow — akses guest dan klaim akun

1. Guest checkout tetap membuat `Order` dengan `email`; `userId = null`.
2. Setelah sukses, server menetapkan cookie `order_access` bertanda tangan (7 hari) untuk order tersebut.
3. Guest bisa membuka `/order/<orderNumber>` di browser yang sama; dari perangkat lain, masukkan order number + email.
4. Guest yang membuat akun dengan email sama:
   - sistem mencari order `fulfilled` dengan email tersebut dan `userId = null`;
   - order dikaitkan ke `userId`;
   - entitlement yang ada diberi `userId`;
   - grant lama tetap valid sampai kedaluwarsa; library menerbitkan grant baru.
5. Konflik email (akun sudah ada): gunakan login, bukan membuat akun baru; jangan membocorkan apakah email terdaftar.

## Flow — langganan All-Access

1. Pelanggan membuka `/all-access`, memilih bulanan/tahunan, wajib login (email terverifikasi) atau daftar lebih dulu.
2. `POST /api/checkout/subscription` membuat `Order` kind `subscription` + `Payment`.
3. Setelah pembayaran valid:
   - `Subscription` dibuat `active`, `currentPeriodStart = now`, `currentPeriodEnd = now + 30/365 hari`;
   - akses ke semua produk `includedInSubscription = true` dihitung dari status langganan, bukan dari entitlement per produk;
   - email aktivasi dikirim.
4. Library menampilkan tab "Langganan" berisi seluruh katalog yang termasuk; tombol unduh membuat grant 10 menit / 1 unduhan.
5. Reminder H-3 dan H-1 dikirim ke email (job idempoten).
6. Perpanjangan: pelanggan membayar invoice baru; `currentPeriodEnd` ditambah dari **max(now, periodEnd lama)** sehingga sisa hari tidak hangus.
7. Jika tidak diperpanjang:
   - `currentPeriodEnd` lewat → status `expired` setelah grace 3 hari;
   - akses berhenti; file yang sudah diunduh tetap ada di perangkat pelanggan (tidak bisa ditarik);
   - library menampilkan CTA perpanjang.
8. Pembatalan: `cancelAtPeriodEnd = true`; akses tetap sampai akhir periode. Tidak ada refund otomatis untuk periode berjalan kecuali kebijakan admin.
9. Auto-charge **tidak** ada di v1; pelanggan selalu membayar invoice baru.

## Flow — course

1. Pelanggan membeli course atau punya langganan aktif yang mencakup course.
2. Halaman course menampilkan modul dan lesson; lesson `isPreview` bisa dibuka tanpa akses.
3. Lesson terkunci menampilkan CTA beli/langganan.
4. Setelah akses valid, pelanggan membuka lesson: video URL (YouTube unlisted/Vimeo) di-embed, teks dan lampiran ditampilkan.
5. Menandai lesson selesai membuat `LessonProgress` (user, lesson, completedAt); progress course = jumlah lesson selesai / total.
6. Progress hanya untuk user login; guest yang membeli course diminta klaim akun untuk menyimpan progress.
7. Tidak ada quiz, sertifikat, atau ujian di MVP.

## Flow — lisensi software

1. Produk `software` dengan `licenseRequired = true` menerbitkan `LicenseKey` saat order fulfilled.
2. Key format `TV-XXXX-XXXX-XXXX`, unik, dikirim di halaman sukses + email + library.
3. Aplikasi pelanggan memanggil `POST /api/licenses/verify` dengan `productSlug`, `key`, dan `instanceId`.
4. Server memeriksa key aktif, produk cocok, belum revoked, dan jumlah aktivasi < `maxActivations` (default 3).
5. Aktivasi pertama menyimpan `LicenseActivation`; aktivasi berikutnya dengan `instanceId` sama tidak menambah counter.
6. Refund penuh/chargeback → `LicenseKey.revoked`; verifikasi berikutnya mengembalikan `valid: false`, `reason: "revoked"`.
7. Admin bisa revoke manual dengan alasan; audit log wajib.

## Flow — refund dan pencabutan akses

1. Pelanggan mengajukan refund lewat halaman pesanan atau email support; tidak ada tombol refund otomatis.
2. Admin membuka detail order → **Buat Refund**, memilih penuh/sebagian, alasan, dan status.
3. Sistem menampilkan peringatan: refund penuh akan mencabut akses dan lisensi.
4. Setelah transfer manual, admin menandai `processed` + referensi.
5. Refund penuh:
   - `Order.status = refunded`;
   - semua `Entitlement` order `revokedAt = now`;
   - semua `DownloadGrant` aktif `revokedAt = now`;
   - `LicenseKey` terkait `revoked`;
   - email pemberitahuan dikirim.
6. Refund sebagian:
   - `Order.status = partially_refunded`;
   - akses **tetap** (mengikuti pola Gumroad);
   - `paidAmount` tidak berubah; laporan menghitung net.
7. Chargeback dari provider diperlakukan seperti refund penuh.

## Flow — admin menerbitkan produk

1. **Produk → Baru**: isi judul, slug otomatis, kind, deskripsi singkat, deskripsi lengkap.
2. **Harga**: tambah `ProductPrice` IDR (dan opsional USD untuk fase 2), harga coret, `includedInSubscription`.
3. **File & Versi**: upload file ke R2 via presigned PUT; server menyimpan metadata (nama, ukuran, checksum, content type). File pertama menjadi versi `1.0.0`.
4. **Media**: unggah cover + galeri; tandai preview publik.
5. **Course** (jika kind course): tambah modul, lesson, video URL, lampiran, tandai lesson preview.
6. **Lisensi**: aktifkan `licenseRequired`, pilih max aktivasi, tempel teks lisensi.
7. **SEO**: meta title, description, OG image.
8. **Publish**: validasi minimal (harga > 0, minimal 1 file untuk non-course, minimal 1 lesson untuk course, cover ada). Status `published`, `publishedAt = now`.
9. Menambah versi baru: buat `ProductRelease`, upload file, kirim email "update tersedia" ke pembeli (opsional, default mati).

## Failure flows

| Kejadian | Perilaku sistem | UI |
|---|---|---|
| R2 tidak bisa memberi signed URL | Grant tetap valid, unduhan gagal | "Unduhan sedang gangguan. Coba lagi atau hubungi support." |
| Resend mati | Entitlement tetap diberikan; email job retry | Halaman sukses tetap menampilkan tombol unduh; admin lihat email gagal |
| Midtrans mati saat checkout | Order dibuat, `snapRedirectUrl = null` | "Pembayaran online gangguan. Coba lagi atau hubungi support." |
| Webhook tidak datang | Rekonsiliasi 10 menit | Status "Menunggu konfirmasi" |
| Signature webhook salah | Tolak 401 | Tidak ada perubahan |
| Email bounce | Job `failed`, tampil di admin | Admin kirim ulang / hubungi manual |
| File hilang di R2 | Signed URL 404 | Unduhan gagal; admin harus re-upload versi |
| Kupon habis saat checkout | Checkout 409 `COUPON_EXHAUSTED` | Hapus kupon, tampilkan total baru |

## Management flows

- **Ubah harga:** berlaku untuk order baru; order lama menyimpan harga snapshot.
- **Arsip produk:** hilang dari katalog, tetap bisa diunduh pembeli lama.
- **Hapus produk:** hanya jika tidak punya order; jika ada, gunakan arsip.
- **Ganti file versi:** pembeli mendapat versi terbaru; grant lama tetap mengarah ke versi saat grant dibuat? **Keputusan:** grant mengarah ke file versi terbaru saat diakses, agar perbaikan bug langsung terasa. Riwayat versi tetap tersedia di library.
- **Nonaktifkan langganan:** plan `isActive = false`; pelanggan aktif tetap sampai periodEnd, tidak bisa membeli baru.
- **Hapus akun pelanggan:** anonimisasi email/nama, pertahankan order untuk pembukuan; akses dicabut.
