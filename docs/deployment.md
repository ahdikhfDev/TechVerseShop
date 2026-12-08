# Deployment & Go-Live

Panduan ini mengasumsikan deployment single-region dengan Next.js standalone + PostgreSQL 16 terkelola, plus layanan Midtrans, Cloudflare R2, dan Resend.

## 1. Prasyarat produksi

- Node.js 22+
- PostgreSQL 16 (Neon, Supabase, RDS, atau VM)
- Domain HTTPS (cookie `Secure` memerlukan HTTPS)
- Akun Midtrans (production) + server/client key
- Bucket Cloudflare R2 privat + API token
- Resend + domain terverifikasi (SPF/DKIM)
- Scheduler eksternal (cron) bila instance lebih dari satu

## 2. Environment variables

Salin `.env.example`, lalu isi:

| Variable | Produksi | Catatan |
| --- | --- | --- |
| `NODE_ENV` | `production` | Cookie secure & log JSON |
| `APP_BASE_URL` | `https://techverse.id` | Dipakai di email, signed URL, origin check |
| `DATABASE_URL` | URL Postgres | Wajib `sslmode=require` bila penyedia mensyaratkan |
| `SESSION_SECRET` | string acak ≥ 32 | Rotasi akan logout semua sesi |
| `MIDTRANS_MOCK` | `false` | Jangan biarkan true di produksi |
| `MIDTRANS_IS_PRODUCTION` | `true` | Sandbox: false |
| `MIDTRANS_SERVER_KEY` / `CLIENT_KEY` | dari dashboard | Server key hanya di server |
| `STORAGE_DRIVER` | `r2` | `local` hanya untuk demo |
| `R2_*` | kredensial bucket | Bucket harus privat |
| `EMAIL_DRIVER` | `resend` | `mock` menulis file lokal |
| `RESEND_API_KEY`, `EMAIL_FROM` | domain terverifikasi | Format `TechVerse <hello@domain>` |
| `CRON_SECRET` | string acak | Untuk `/api/worker/tick` |
| `WORKER_ENABLED` | `false` bila cron eksternal | Worker standalone tidak membaca flag ini |
| `ORDER_EXPIRY_MINUTES` | 60 | Default |
| `DOWNLOAD_LIMIT`, `GRANT_TTL_HOURS` | 5, 72 | Default per produk dapat menimpa |
| `SUBSCRIPTION_GRACE_DAYS` | 3 | Akses setelah periode berakhir |

Jangan commit `.env`. Gunakan secret manager platform.

## 3. Database

```bash
npm ci
npx prisma migrate deploy
npm run db:seed   # HANYA untuk demo/staging baru
```

Seed bersifat destruktif (TRUNCATE). Jangan jalankan di database produksi yang sudah berisi data.

Rekomendasi:
- Aktifkan backup harian + PITR.
- Connection pooling (PgBouncer/Neon pooler) untuk banyak lambda.
- Index trigram sudah dibuat oleh migrasi.

## 4. Build & start

```bash
npm run build
npm start                 # next start -p 3001
```

`next.config.ts` memakai `output: "standalone"`. Untuk Docker/PM2:

```bash
node .next/standalone/server.js
```

Pastikan folder `public/` dan `.next/static/` disalin ke samping `server.js`, serta `prisma/` tersedia bila menjalankan migrasi dari image yang sama. `prisma generate` dijalankan otomatis lewat `postinstall`.

### Worker

Pilihan A — proses terpisah (disarankan):

```bash
npm run worker
```

Pilihan B — scheduler eksternal:

```bash
curl -X POST https://techverse.id/api/worker/tick \
  -H "Authorization: Bearer $CRON_SECRET"
```

Jadwalkan setiap 1 menit. Endpoint menjalankan email queue, expire order, expire langganan, dan rekonsiliasi pembayaran.

## 5. Cloudflare R2

1. Buat bucket privat (contoh `techverse-private`).
2. Buat API token dengan akses Object Read & Write untuk bucket tersebut.
3. Isi `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
4. Jangan aktifkan public access. Aplikasi memakai presigned GET 5 menit.
5. Set CORS bila perlu (biasanya tidak perlu karena redirect server-side).
6. Uji upload dari admin > produk > upload rilis.

Catatan: `R2_PUBLIC_BASE_URL` disediakan untuk kebutuhan masa depan (cover publik), bukan untuk file produk.

## 6. Midtrans

1. Daftarkan URL webhook: `https://techverse.id/api/payments/midtrans/webhook`.
2. Aktifkan notifikasi untuk settlement, pending, expire, deny, cancel, refund.
3. Isi server/client key dan `MIDTRANS_IS_PRODUCTION=true`.
4. Uji di sandbox terlebih dahulu: lakukan pembelian, pastikan webhook mengubah order menjadi `fulfilled`.
5. Pastikan nominal integer IDR dan order id unik (`TV-<number>-<attempt>`).
6. Refund otomatis Midtrans tidak dipanggil oleh aplikasi; admin memproses refund di dashboard Midtrans, lalu mencatat prosesnya di admin TechVerse agar akses dicabut dan email terkirim. Untuk otomasi penuh, tambahkan pemanggilan API refund Midtrans di `processRefund`.

## 7. Resend

1. Verifikasi domain dan pasang SPF/DKIM.
2. Set `EMAIL_DRIVER=resend`, `RESEND_API_KEY`, `EMAIL_FROM`.
3. Pastikan `APP_BASE_URL` benar agar tautan verifikasi/unduhan tidak mengarah ke localhost.
4. Pantau `email_logs` dan job gagal di admin.

## 8. Reverse proxy & keamanan

- Terminasi TLS di load balancer/reverse proxy.
- Teruskan `X-Forwarded-For` agar rate limit dan audit IP benar.
- Batasi ukuran body upload (maks. 500MB per file) di proxy; route handler juga memvalidasi.
- Set header HSTS, `X-Content-Type-Options`, dan frame protection di proxy.
- Jalankan `next start` sebagai user non-root.
- Pisahkan akses database dan storage per environment.

## 9. Observability

- Log JSON (pino) ke stdout; kumpulkan via platform.
- `GET /api/health` mengecek database + mode provider.
- Pantau:
  - job gagal (`jobs.status = failed`).
  - payment `needsReview`, `isOrphan`, `isDuplicate`.
  - refund requested menumpuk.
  - email failed.
  - kapasitas database dan storage.

## 10. Backup & pemulihan

- Backup harian database + uji restore berkala.
- Backup bucket R2 (versioning) untuk file produk.
- Simpan `.env` di secret manager, bukan di image.
- Rollback aplikasi: deploy image sebelumnya; migrasi dibuat additive agar aman. Untuk migrasi destruktif, siapkan prosedur khusus.

## 11. Checklist go-live

- [ ] `MIDTRANS_MOCK=false`, kredensial valid, webhook terdaftar.
- [ ] `STORAGE_DRIVER=r2`, bucket privat, upload & download diuji.
- [ ] `EMAIL_DRIVER=resend`, domain terverifikasi, email sampai inbox.
- [ ] `SESSION_SECRET` dan `CRON_SECRET` diganti.
- [ ] `APP_BASE_URL` HTTPS, cookie secure.
- [ ] Migrasi diterapkan, seed demo TIDAK dijalankan.
- [ ] Worker/cron berjalan dan email terkirim.
- [ ] Uji alur: checkout tamu, checkout akun, kupon, pembayaran, unduh, refund, lisensi, langganan.
- [ ] Backup & monitoring aktif.
- [ ] Halaman legal, kontak support, dan rekening/entitas bisnis diperbarui.
