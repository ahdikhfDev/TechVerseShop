# 12 — Security

## Baseline

Toko menyimpan email, riwayat pembelian, file berbayar, dan akses lisensi. Baseline: validasi server, least privilege, secret hanya di env, file tidak pernah publik, dan setiap akses ke aset dicek ulang.

## Secrets

| Secret | Dipakai | Rotasi |
|---|---|---|
| `SESSION_SECRET` | tanda tangan cookie | 90 hari/insiden |
| `MIDTRANS_SERVER_KEY` | Snap + signature | sesuai provider |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | presigned URL | 90 hari |
| `RESEND_API_KEY` | email | 90 hari |
| `CRON_SECRET` | job internal | 90 hari |
| `SEED_ADMIN_PASSWORD` | seed awal | hapus setelah seed |

- `.env` tidak masuk git; `.env.example` tanpa nilai.
- Log Pino redact: `authorization`, `cookie`, `password`, `token`, `serverKey`, `secret`, `key`.
- Jangan pernah menaruh secret di bundle client, URL, atau pesan error.

## Authentication and session

- Password Argon2id; minimal 12 karakter; cek daftar password umum.
- Session token 32 byte acak, disimpan sebagai hash; cookie `HttpOnly`, `Secure`, `SameSite=Lax`, 30 hari customer / 8 jam admin.
- Rotasi session saat login; logout mencabut di DB.
- Rate limit login 5/15 menit; pesan error generik.
- Email verification 24 jam, sekali pakai; reset password 1 jam.
- Role dicek di server untuk setiap route admin (`requireRole`).
- Tidak ada 2FA di MVP; admin wajib password manager.

## CSRF and CORS

- Mutasi berbasis cookie memakai double-submit token `X-CSRF-Token` (nilai dari session) atau origin check pada Server Actions.
- CORS hanya `APP_BASE_URL`; tidak ada `*` dengan credentials.
- Webhook tidak memakai CSRF; keamanan dari signature.

## Input and output

- Zod di semua boundary (body, query, params).
- Rich text produk disanitasi dengan allowlist tag (p, h2/h3, ul/ol/li, strong, em, a, code, pre, img https); tanpa script/style/iframe.
- Nama, catatan, alasan dibatasi panjang; karakter kontrol dibuang.
- React meng-escape; `dangerouslySetInnerHTML` hanya untuk deskripsi yang sudah disanitasi.
- Query Prisma parameterized; `$queryRaw` dengan `Prisma.sql`.
- URL media hanya https; tolak `javascript:`, `data:`, IP privat (kecuali dev).
- Slug regex `[a-z0-9-]`; mencegah path traversal di object key.

## File and download security

- Bucket R2 private; tidak ada object ACL public; signed URL 5 menit.
- `objectKey` tidak pernah dikirim ke browser.
- Grant token 32 byte, disimpan hash; tidak bisa ditebak.
- Cek entitlement, revoked, expiry, dan hitungan unduhan pada **setiap** request.
- Rate limit unduhan; log IP/UA untuk audit.
- Presigned PUT hanya untuk admin, expiry 10 menit, content-type dan ukuran dibatasi.
- HEAD object setelah upload untuk memastikan ukuran/MIME; checksum dicatat.
- File preview dipisahkan dari file produk.
- Jangan menjalankan file yang diunggah; tidak ada image processing server-side di MVP.

## Payment security

- Signature SHA512 + `timingSafeEqual`.
- Amount dan order ID dicocokkan; order harus ada dan milik payment.
- Status tidak pernah diambil dari halaman finish/query.
- Pembuatan transaksi tidak di-retry otomatis.
- Refund hanya admin; total refund divalidasi dalam transaksi.
- Payload mentah hanya admin; tidak ditampilkan ke pelanggan.
- Kartu ditangani Midtrans; tidak ada data kartu di server.

## License API

- Key entropy cukup (12 karakter dari alfabet 32 → 60 bit); rate limit 10/menit/key + 30/menit/IP.
- Jangan membocorkan email/nama dari key.
- Aktivasi dibatasi `maxActivations`; instance sama tidak menambah.
- Revoke segera berlaku; cache verifikasi di sisi klien adalah tanggung jawab vendor software.
- Endpoint publik tidak boleh menerima `productId` internal; pakai slug.

## PII and privacy

- Data: email, nama, telepon (opsional), IP unduhan, riwayat order.
- Email ditampilkan tersamar di list admin; penuh hanya di detail yang dibutuhkan support.
- Jangan mengirim PII ke DeepWiki/AI/analytics; hanya Midtrans, R2, email provider.
- Retensi: IP unduhan 90 hari; audit 1 tahun; email log 1 tahun; order disimpan untuk pembukuan.
- Hapus akun = anonimisasi, bukan hapus order.
- Kebijakan privasi menjelaskan data yang dikumpulkan dan cara meminta penghapusan.

## Admin security

- Role admin/support; support tidak bisa refund/ubah harga.
- Aksi sensitif memakai dialog konfirmasi yang menyebut dampak.
- Audit log tidak bisa dihapus dari UI.
- Session admin 8 jam; logout otomatis saat password berubah.
- Jangan menampilkan `objectKey`, secret, atau raw payload di UI tanpa kebutuhan.

## Web security headers

| Header | Nilai |
|---|---|
| HSTS | `max-age=15552000; includeSubDomains` |
| CSP | `default-src 'self'`; `img-src 'self' https: data:`; `script-src 'self'`; `connect-src 'self' https://app.midtrans.com https://api.midtrans.com`; `frame-src https://www.youtube.com https://player.vimeo.com` |
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=()` |

CSP harus diuji dengan Snap dan embed video; jangan memakai `unsafe-eval`.

## Rate limits and abuse

- Checkout 10/10 menit/IP; payment create 5/menit/order; lookup order 10/10 menit/IP.
- Download 10/menit/IP/grant; license 10/menit/key.
- Newsletter 5/jam/IP.
- Deteksi grant mencurigakan: satu grant dari > 10 IP/24 jam → tandai `suspicious`.
- Tidak ada CAPTCHA di MVP; tambah Turnstile jika spam checkout muncul.

## Threat model

| Ancaman | Dampak | Mitigasi |
|---|---|---|
| File publik bocor | Kerugian produk | Bucket private, signed URL, no objectKey |
| Token unduh ditebak/dishare | Pembajakan | Token 32 byte, batas unduh, revoke, audit IP |
| Refund tapi akses tetap | Kerugian | Revoke entitlement/grant/license dalam transaksi |
| Webhook palsu | Akses gratis | Signature + amount + order lookup |
| Replay webhook | Entitlement dobel | PaymentEvent unik |
| Pembayaran setelah expired | Uang tanpa akses | Orphan + refund + alert |
| Kupon disalahgunakan | Diskon berlebih | Kuota, scope, validasi server, satu kupon |
| Brute force login | Akun diambil | Rate limit, Argon2id, pesan generik |
| XSS lewat deskripsi produk | Session admin dicuri | Sanitasi allowlist + CSP |
| CSRF admin | Perubahan produk/refund | Token + SameSite |
| SQL injection | Data bocor | Prisma/parameter binding |
| Presigned URL disalahgunakan | Upload file berbahaya | Hanya admin, content-type/size, checksum, tidak dieksekusi |
| Insider support | Refund/akses ilegal | Role, audit, admin-only refund |
| Piracy | Kehilangan penjualan | Batas unduh, lisensi, watermark fase 2 |
| Email provider compromise | Spam/phishing | API key terbatas, domain SPF/DKIM/DMARC |
| Backup bocor | PII bocor | Backup terenkripsi, akses terbatas |

## Incident response

1. Cabut session admin/customer (`DELETE FROM sessions`) dan rotasi `SESSION_SECRET`.
2. Rotasi Midtrans/R2/Resend jika dicurigai.
3. Simpan log + snapshot DB sebelum memperbaiki.
4. Identifikasi order/entitlement terdampak; jangan hapus bukti.
5. Perbaiki, uji, deploy; tulis catatan insiden.
6. Beri tahu pelanggan jika data pribadi terdampak.

## Security acceptance

- [ ] Bucket tidak bisa diakses publik; URL produk tanpa grant gagal.
- [ ] Grant tidak valid/expired/revoked menghasilkan 403/410.
- [ ] Refund penuh mencabut akses dalam satu transaksi.
- [ ] Webhook tanpa signature valid ditolak.
- [ ] Semua route admin menolak role yang salah.
- [ ] Password/token tidak muncul di log atau response.
- [ ] Sanitasi rich text menolak `<script>` dan `onerror`.
- [ ] CSP tidak memblokir Midtrans/video dan tidak ada error console.
- [ ] Rate limit login/checkout/download/license terbukti.
- [ ] Backup terenkripsi dan restore diuji.
