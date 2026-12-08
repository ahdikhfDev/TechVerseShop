# 08 — Customer Accounts & Library

## Goal

Pelanggan bisa membeli tanpa hambatan, lalu menemukan kembali semua yang pernah dibeli, mengunduh ulang, melihat lisensi, dan mengelola langganan di satu tempat.

## Identity model

| Jenis | Cara masuk | Bisa apa |
|---|---|---|
| Guest | Tanpa akun | Checkout, akses order lewat orderNumber + email/cookie, unduh dari email |
| Customer | Email + password | Library, unduh ulang, invoice, langganan, lisensi, klaim order guest |
| Admin | Email + password | Semua |
| Support | Email + password | Lihat order/customer, kirim ulang email; tidak bisa ubah harga/refund |

- Satu email = satu akun. Tidak ada login sosial di MVP.
- Akun guest tidak dibuat otomatis; pelanggan memilih "Buat akun" saat checkout atau mendaftar setelahnya.
- Email harus diverifikasi sebelum klaim order dan sebelum mengelola langganan? **Keputusan:** verifikasi diperlukan untuk claim dan langganan; pembelian guest tetap bisa tanpa verifikasi.

## Registration and login

- Register: nama, email, password (min 12), checkbox syarat.
- Verifikasi email: token 32 byte, hash disimpan, berlaku 24 jam; kirim ulang maksimal 3×/jam.
- Login: email + password; pesan error generik; rate limit 5/15 menit per email+IP.
- Session: token acak, hash di DB, cookie `tv_session` HttpOnly, Secure, SameSite=Lax, 30 hari (customer) / 8 jam (admin, dengan opsi remember 30 hari).
- Logout mencabut session di server.
- Reset password: token 1 jam, sekali pakai; selalu balas "jika email terdaftar, kami kirim tautan".
- Ganti email: butuh password + verifikasi email baru; order lama tetap terkait user, bukan email.
- Tidak ada 2FA di MVP; admin disarankan memakai password manager.

## Guest checkout and claim

- Checkout guest menetapkan cookie `order_access` (7 hari).
- Halaman order bisa dibuka dengan cookie atau `orderNumber` + email (rate limit 10/10 menit/IP).
- Klaim otomatis saat register/login dengan email sama:
  - order `fulfilled` dengan `userId = null` dan email sama dikaitkan;
  - entitlement ikut dikaitkan;
  - grant lama tetap valid;
  - tampilkan "X pembelian lama berhasil ditambahkan".
- Order yang sudah refund/revoked tidak diklaim.
- Jika email sudah terdaftar dan pelanggan lupa password, gunakan reset; jangan membuat akun duplikat.

## Library

Route `/library`, wajib login. Tiga tab:

### Pembelian

- Kartu per produk: cover, judul, kind, tanggal, versi terbaru, status akses.
- Aksi: `Unduh` (grant 10 menit/1), `Lihat file`, `Lisensi`, `Invoice`.
- Produk yang diarsipkan tetap tampil dengan label "Diarsipkan" selama entitlement aktif.
- Entitlement yang dicabut tampil dengan status "Akses berakhir" + alasan (refund).
- Pencarian dan filter kind.

### Langganan

- Status (`active`/`expired`/`cancelled`), plan, periode aktif, hari tersisa.
- CTA `Perpanjang` (ke halaman plan) dan `Batalkan perpanjangan` (dengan konfirmasi).
- Daftar produk yang termasuk, dengan tombol unduh.
- Riwayat invoice langganan.
- Jika tidak aktif: tampilkan benefit + CTA.

### Lisensi

- Daftar key: produk, key (tersamar sampai diklik "Tampilkan"), status, aktivasi (`1/3`), tanggal.
- Aksi: salin, lihat instruksi aktivasi, tautan verifikasi.
- Key revoked tetap terlihat dengan label "Dicabut" (audit untuk pelanggan).

## Orders and invoices

- `/account/orders`: daftar order (nomor, tanggal, total, status, item).
- Detail: item, pembayaran, status, tombol unduh, invoice, ajukan refund (form).
- Invoice HTML print-friendly; tidak ada PDF.
- Refund request: alasan wajib, pilih item, status `requested`; pelanggan melihat status di detail. Tidak ada refund otomatis.
- Jika order `pending_payment`, tampilkan CTA bayar dan countdown; jika `expired`, CTA beli ulang.

## Account settings

- Nama, telepon, password.
- Preferensi email: transaksional selalu aktif; newsletter bisa dimatikan.
- Bahasa (ID; EN fase 2).
- Hapus akun: konfirmasi ketik `HAPUS`; sistem menganonimkan nama/email, mencabut session, menonaktifkan login; order tetap tersimpan untuk pembukuan. File yang sudah diunduh tidak bisa ditarik.
- Unduh data (fase 2): ekspor JSON berisi order, entitlement, subscription.

## Newsletter

- Form di footer/home: email + checkbox setuju.
- Single opt-in dengan disclaimer; setiap email punya tautan unsubscribe.
- `NewsletterSubscriber` menyimpan status `subscribed|unsubscribed`, source, timestamps.
- Tidak ada kampanye otomatis di MVP; admin bisa ekspor CSV untuk alat eksternal (fase 2).

## Support

- Halaman bantuan: FAQ unduhan, lisensi, refund, langganan.
- Kontak: email support + form (nama, email, order number opsional, pesan).
- Tiket disimpan di `SupportMessage`; admin/support membalas via email (bukan helpdesk penuh).
- Jangan pernah meminta password pelanggan.
- Jika pelanggan kehilangan akses: support bisa kirim ulang email atau minta admin buat grant manual.

## Security and privacy

- Password Argon2id; tidak pernah dikembalikan API.
- Session dicabut saat password berubah / akun dihapus.
- Rate limit login, register, reset, lookup order, dan download.
- Akses library selalu berdasarkan `userId` dari session, bukan parameter URL.
- Jangan menampilkan email lengkap di halaman publik.
- Log tidak memuat password/token; email boleh di log internal dengan redaksi.
- CSRF untuk form yang memakai cookie; Next.js Server Actions memakai origin check + token.

## Acceptance

- [ ] Guest bisa checkout dan membuka order dengan nomor + email.
- [ ] Register dengan email order guest mengklaim pembelian.
- [ ] Library menampilkan pembelian, langganan, dan lisensi.
- [ ] Unduh ulang membuat grant baru dan berhasil.
- [ ] Refund penuh membuat status akses berakhir di library.
- [ ] Langganan aktif menampilkan produk included; yang dikecualikan tidak muncul.
- [ ] Cancel at period end tetap memberi akses sampai akhir periode.
- [ ] Reset password tidak membocorkan keberadaan email.
- [ ] Hapus akun menganonimkan identitas dan mencabut session.
