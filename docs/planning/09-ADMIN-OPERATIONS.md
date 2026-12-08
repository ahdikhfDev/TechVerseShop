# 09 — Admin Operations

## Goal

Satu operator harus bisa menjalankan toko dari dashboard: menerbitkan produk, memantau pesanan, menangani refund, memperpanjang langganan, dan melihat angka — tanpa menyentuh database.

## Roles

| Aksi | Admin | Support |
|---|---|---|
| Lihat dashboard & laporan | ✓ | — |
| Produk: buat/ubah/publish/arsip | ✓ | — |
| Upload file & versi | ✓ | — |
| Harga, kupon, koleksi, banner | ✓ | — |
| Lihat pesanan & pelanggan | ✓ | ✓ |
| Kirim ulang email / grant manual | ✓ | ✓ (grant butuh alasan, tercatat) |
| Refund (buat/approve/process) | ✓ | — |
| Perpanjang langganan manual | ✓ | — |
| Revoke lisensi | ✓ | — |
| Ubah pengaturan toko | ✓ | — |
| Audit log | ✓ | — |

Semua pembatasan ditegakkan di route handler, bukan hanya menu.

## Dashboard

Kartu (default 30 hari, bisa ganti rentang):

1. **Pendapatan** — `sum(Payment.paid)` − refund `processed`; tampilkan bruto dan net.
2. **Order** — jumlah order fulfilled, konversi dari checkout (order dibuat vs fulfilled).
3. **AOV** — net revenue / jumlah order fulfilled.
4. **Langganan aktif** — jumlah, MRR sederhana (`harga bulanan + tahunan/12`), renewal rate.
5. **Produk terlaris** — 5 produk berdasarkan revenue.
6. **Perlu tindakan** — refund `requested`, payment `needsReview`/`isOrphan`, email `failed`, produk `draft` tanpa file, langganan expired dalam 3 hari.
7. **Grafik** — bar 14 hari revenue/order (CSS/SVG sederhana, tanpa library berat).

## Products

**List:** filter status (draft/published/archived), kind, kategori, pencarian; kolom judul, kind, harga, Terjual, status, update terakhir.

**Editor tabs:**

1. **Info** — judul, slug, kind, deskripsi singkat (≤ 180), deskripsi panjang (rich text), kategori, tag, `includedInSubscription`, `licenseRequired`.
2. **Harga** — IDR price, compareAt, downloadLimit, maxActivations (software), plan inclusion.
3. **File & versi** — daftar rilis; upload presigned; metadata; tandai preview; set rilis default; unduh untuk verifikasi.
4. **Media** — cover, galeri, video preview; alt text; urutan.
5. **Course** — modul, lesson (judul, slug, video URL, durasi, teks, lampiran, preview).
6. **Lisensi** — teks lisensi, instruksi aktivasi, max activation.
7. **SEO** — title, description, OG image, canonical, previous slug.
8. **Publikasi** — status, jadwal publish (opsional fase 2), checklist validasi.

**Publish validation:**

- Judul ≥ 3 karakter, slug unik.
- Harga > 0 (kecuali produk gratis internal; tidak ada di MVP).
- Minimal 1 file utama untuk template/preset/ebook/software; minimal 1 lesson untuk course; minimal 2 produk untuk bundle.
- Cover https; kategori ada; teks lisensi ada.
- File terakhir sudah commit + checksum.
- Jika validasi gagal, tampilkan daftar item yang kurang.

**Aksi:** duplicate product (draft baru), arsip, restore, preview publik sebagai admin.

## Orders

- List: nomor, tanggal, email, total, status, payment method, item count; filter status/tanggal/cari.
- Detail: customer, item snapshot, payment, entitlement, download grant, license, email log, audit.
- Aksi:
  - **Kirim ulang email** (receipt/download) — job baru, tidak menghapus log.
  - **Grant manual** — buat entitlement/grant/license dengan alasan wajib.
  - **Refund** — buat permintaan, approve/reject, process + referensi.
  - **Tandai perlu ditinjau** — untuk payment aneh.
  - **Ubah email order** — dengan alasan + audit, untuk typo; hanya jika belum diklaim akun lain.
  - **Batalkan order pending** — melepas payment pending; tidak ada refund karena belum dibayar.
- Tidak ada tombol "tandai lunas" tanpa payment record; gunakan grant manual dengan alasan, atau catat payment manual (khusus transfer di luar Midtrans, fase 2).

## Refunds

1. Buka refund `requested` atau buat baru.
2. Sistem menampilkan: total payment, refund sebelumnya, sisa yang boleh, status unduhan (jumlah unduhan), umur order.
3. Admin memilih penuh/sebagian, alasan (wajib), catatan internal.
4. Approve → proses transfer manual → `Process` + `providerRefundId`.
5. Refund penuh otomatis mencabut akses; UI memperingatkan.
6. Refund sebagian mempertahankan akses; UI menjelaskan.
7. Semua langkah masuk audit log.
8. Refund tidak bisa melebihi `Payment.amount`; percobaan kedua ditolak.

## Subscriptions

- List: customer, plan, status, period end, hari tersisa, auto-cancel.
- Aksi:
  - **Perpanjang manual** — tambah hari (default 30/365), alasan, audit. Dipakai untuk kompensasi.
  - **Batalkan** — set cancel at period end.
  - **Aktifkan kembali** — jika belum lewat grace.
  - **Lihat invoice** — order terkait.
- Tidak ada tombol mengubah harga plan untuk pelanggan aktif; harga baru berlaku untuk pembelian berikutnya.
- Menonaktifkan plan tidak memengaruhi pelanggan aktif.

## Licenses

- List: key (tersamar), produk, order, status, aktivasi, terakhir diverifikasi.
- Detail: aktivasi (instance/IP/tanggal), riwayat verifikasi.
- Aksi: revoke (alasan wajib), unrevoke hanya admin + audit (khusus salah revoke).
- Tidak bisa mengubah key; jika perlu, revoke + issue manual lewat grant.

## Customers

- List: email (tersamar di list), nama, total order, total belanja, langganan, terakhir aktif.
- Detail: order, entitlement, subscription, license, catatan support.
- Aksi: kirim reset password (trigger email), grant manual, anonymize (hapus akun).
- Support tidak bisa melihat password/hash.

## Coupons, collections, banners

- **Coupon:** kode, tipe, nilai, min belanja, kuota, periode, scope, aktif. Validasi tumpang tindih kode.
- **Collection:** judul, slug, deskripsi, cover, produk (urut), aktif.
- **Banner:** eyebrow, judul, subjudul, CTA, gambar, warna, urutan, aktif; maksimal 3 aktif.
- Semua perubahan langsung terlihat di storefront (tanpa cache lebih dari 60 detik).

## Reports

Definisi:

| Laporan | Rumus |
|---|---|
| Revenue bruto | `sum(Payment.amount)` status `paid` pada `paidAt` |
| Refund | `sum(Refund.amount)` status `processed` |
| Revenue net | bruto − refund |
| Penjualan per produk | item price × qty dari order fulfilled, dikurangi refund proporsional (tampilkan bruto + net) |
| Order count | jumlah order fulfilled |
| AOV | net / order count |
| Langganan aktif | subscription `active` atau dalam grace |
| MRR | (bulan × harga bulanan) + (tahun × harga tahunan / 12) |
| Renewal rate | pelanggan yang memperpanjang / yang jatuh tempo |
| Conversion | order fulfilled / checkout dibuat |
| Download | jumlah `DownloadEvent` sukses per produk |

Catatan: revenue diakui **saat pembayaran diterima** (cash basis), bukan dialokasikan per hari. Langganan tahunan dihitung penuh saat dibayar; MRR hanya metrik operasional, bukan akuntansi.

Ekspor CSV fase 2; MVP tabel + print.

## Settings

| Setting | Default |
|---|---|
| Nama toko | TechVerse |
| Tagline | Discover. Shop. Upgrade. |
| Email support | support@… |
| Base URL | https://… |
| Mata uang tampilan | IDR |
| Download limit default | 5 |
| Grant TTL email | 72 jam |
| Order expiry | 60 menit |
| Subscription grace | 3 hari |
| Teks lisensi default | standar |
| Newsletter single opt-in | aktif |
| Reminder langganan | H-3 dan H-1, 09:00 |

Perubahan setting dicatat (before/after) di audit log.

## Email log

- Daftar email: jenis, penerima (tersamar), status (`queued|sent|failed`), error, waktu, order terkait.
- Aksi retry.
- Template tidak bisa diedit dari UI di MVP; perubahan lewat kode + review.

## Audit log

- Mencatat: login admin, perubahan produk/harga/file, publish/arsip, refund, grant manual, extend subscription, revoke license, perubahan setting, anonymize customer.
- Field: actor, action, entity, entityId, before/after (JSON), IP, UA, waktu.
- Read-only; retensi minimal 1 tahun.

## Daily operations checklist

1. Cek "Perlu tindakan" (refund, payment aneh, email gagal).
2. Cek order `pending_payment` yang hampir expired.
3. Cek langganan yang habis dalam 3 hari (reminder terkirim).
4. Cek file produk baru sudah bisa diunduh (sampling).
5. Cocokkan revenue hari ini dengan Midtrans.
6. Cek produk draft yang menumpuk.
7. Backup database sukses (lihat deployment).

## Staff restrictions

- Support tidak melihat laporan keuangan lengkap; hanya order dan customer.
- Support tidak bisa refund/revoke/ubah harga.
- Support melihat email pelanggan penuh hanya saat menangani order; list tersamar.
- Semua aksi support tetap diaudit.
