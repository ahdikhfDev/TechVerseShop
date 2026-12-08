# Demo Script

Panduan presentasi TechVerse dari nol sampai admin. Estimasi 10–15 menit.

## Persiapan

```powershell
npm install
copy .env.example .env
npm run db:deploy
npm run db:seed
npm run dev
```

Buka `http://localhost:3001`. Biarkan terminal `npm run dev` berjalan; worker email ikut aktif.

Akun:

| Peran | Email | Password |
| --- | --- | --- |
| Admin | admin@techverse.local | techverse-admin-2026 |
| Support | support@techverse.local | techverse-support-2026 |
| Customer | customer@techverse.local | techverse-customer-2026 |

## 1. Storefront (2 menit)

1. Buka beranda. Tunjukkan hero, kategori, produk ramai, All-Access, koleksi, newsletter, FAQ.
2. Klik salah satu kategori di header (mis. **Template & UI Kit**). Tunjukkan filter kategori/tipe/harga dan sorting.
3. Cari “notion” di kolom pencarian. Hasil muncul via ILIKE/trigram.
4. Buka **Founder OS**. Tunjukkan deskripsi, harga coret, badge All-Access, FAQ, related products.
5. Buka **Design System dari Nol**. Tunjukkan kurikulum dan lesson preview.

**Screenshot:** `docs/screenshots/home.png`, `catalog.png`, `product.png`.

## 2. Pembelian tamu (3 menit)

1. Tambahkan **Aurora UI Kit** ke keranjang.
2. Buka keranjang. Terapkan `LAUNCH25` → diskon 25% muncul.
3. Klik **Lanjut ke checkout**. Isi nama/email, setujui syarat, klik **Bayar**.
4. Di halaman pesanan, klik **Simulasikan pembayaran (demo)**.
5. Tunjukkan status berubah menjadi **Selesai**, bagian **Akses & unduhan**, lalu klik **Unduh** → halaman unduhan privat dengan sisa kuota.
6. Buka **Lihat invoice** dan tunjukkan layout cetak.

**Screenshot:** `cart.png`, `checkout.png`, `order-pending.png`, `order-fulfilled.png`, `download.png`.

Yang perlu disebut:
- Midtrans asli tidak dipanggil; tombol demo memakai jalur `applyPaymentStatus` yang sama dengan webhook.
- File disimpan privat; tautan punya batas waktu dan jumlah unduhan.

## 3. Akun & library (2 menit)

1. Masuk sebagai **Customer**.
2. Library menampilkan produk dimiliki, langganan All-Access aktif sampai 29 Desember, serta katalog All-Access.
3. Buka **Design System dari Nol** → course player. Tandai satu lesson selesai; progres bertambah.
4. Salin license key dari library atau buka **Cek Lisensi**:
   - Produk: `nextjs-saas-starter`
   - Key: `TV-DEMO-01KM-4QXR-8T1A`
   - Perangkat: `demo-macbook`
5. Tunjukkan hasil **Lisensi valid** dan aktivasi 1/3.

**Screenshot:** `library.png`, `course.png`, `license-result.png`.

## 4. All-Access (1 menit)

1. Buka **All-Access**. Tunjukkan dua plan, perbandingan beli satuan vs langganan, FAQ.
2. Sebagai customer yang sudah berlangganan, tunjukkan banner aktif di library dan tombol kelola di akun.
3. Jelaskan: tanpa auto-charge, pengingat H-3/H-1, akses berhenti setelah periode + grace.

## 5. Admin (4 menit)

1. Buka `/admin/login`; login admin.
2. **Dashboard**: pendapatan 30 hari, grafik 14 hari, pesanan terbaru, refund/support, produk terlaris.
3. **Pesanan**: buka `TV-DEMO-0007` (pending). Tunjukkan detail pembayaran, tombol batalkan, catatan internal.
4. Buka `TV-DEMO-0008` (refund requested). Tunjukkan entitlement dan refund.
5. **Refund**: setujui lalu proses. Jelaskan refund penuh mencabut akses, grant, dan lisensi.
6. **Produk**: buka editor, tunjukkan cover picker, upload file (maks. 500MB), publish/unpublish.
7. **Laporan**: ganti range 7/30/90 hari, unduh CSV.
8. **Kupon / Koleksi / Banner**: tunjukkan pengelolaan konten.
9. **Email**: preview email HTML dan antrean job.
10. **Audit log**: semua aksi tercatat.
11. **Pengaturan**: mode provider (Midtrans mock, storage local, email mock) dan checklist produksi.

**Screenshot:** `admin-dashboard.png`, `admin-orders.png`, `admin-products.png`, `admin-reports.png`, `admin-product-editor.png`.

## 6. Penutup

Poin yang bisa ditekankan:
- Alur uang dan hak akses dipisahkan jelas: order → payment → fulfillment → entitlement → grant.
- Idempotency, signature webhook, dan event unik mencegah double fulfillment.
- File tidak pernah publik; akses berbasis grant yang bisa dicabut.
- Admin actions tercatat; support punya akses terbatas.
- Mode demo dapat diganti ke Midtrans/R2/Resend hanya lewat environment.

## Troubleshooting demo

| Gejala | Solusi |
| --- | --- |
| Port 3001 sibuk | Hentikan proses lain atau set `PORT=3002` + `APP_BASE_URL` |
| Database tidak siap | `npm run db:up`, lalu `npm run db:deploy` |
| Email tidak muncul | Cek `storage/outbox`, antrean di `/admin/email`, atau jalankan `npm run worker` |
| Data berantakan setelah uji | `npm run db:seed` (destruktif, hanya demo) |
| Ingin reset total | `npm run db:reset` lalu `npm run db:seed` |
