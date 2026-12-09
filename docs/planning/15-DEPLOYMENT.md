# 15 — Deployment

## Target

Satu VPS Linux + PostgreSQL lokal + Next.js + worker. File di Cloudflare R2; email lewat Resend; pembayaran Midtrans. Tidak ada Kubernetes, Redis, atau service tambahan.

```text
Internet
   │
Cloudflare (DNS/proxy opsional)
   │
Caddy :443
   ├─ /             → Next.js :3000
   ├─ /api/*        → Next.js :3000
   └─ /admin/*      → Next.js :3000
        │
Next.js + worker (systemd)  ──►  PostgreSQL :5432
        │
        ├──► Cloudflare R2 (presigned)
        ├──► Midtrans (Snap + status)
        └──► Resend (email)
```

## Prerequisites

- Ubuntu 24.04 LTS, 2 vCPU, 4GB RAM, 60GB SSD (minimum; pantau).
- Node.js 22 LTS, PostgreSQL 16, Caddy 2, Git.
- Domain + akses DNS.
- Bucket R2 private + API token dengan izin object read/write.
- Akun Midtrans (sandbox → production).
- Akun Resend + domain terverifikasi (SPF/DKIM/DMARC).
- Akses SSH key.

## Environment variables

```dotenv
NODE_ENV=production
APP_BASE_URL=https://dwikuntorotech.example
PORT=3000

DATABASE_URL=postgresql://dwikuntorotech:***@127.0.0.1:5432/techverse
SESSION_SECRET=              # 32+ byte acak
SEED_ADMIN_EMAIL=admin@techdwikuntoro.example
SEED_ADMIN_PASSWORD=          # hanya saat seed, lalu kosongkan

MIDTRANS_IS_PRODUCTION=true
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=

R2_ACCOUNT_ID=
R2_BUCKET=techverse-private
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_PUBLIC_BASE_URL=           # hanya untuk preview publik

RESEND_API_KEY=
EMAIL_FROM="TechDwiKuntoro <hello@techdwikuntoro.example>"

CRON_SECRET=                  # endpoint internal development
LOG_LEVEL=info
BACKUP_DIR=/var/backups/techverse
```

Simpan di `/etc/techdwikuntoro/techdwikuntoro.env`, permission `600`, owner service. Jangan pernah commit.

## Build and release

```bash
# CI / mesin build
npm ci
npm run lint
npm run typecheck
npm test
npm run build          # Next.js standalone

# server
sudo -u techverse rsync -a --delete build/ /opt/techverse/
sudo -u techverse npm ci --omit=dev
sudo -u techverse npx prisma migrate deploy
sudo systemctl restart techverse techverse-worker
curl -fsS https://techverse.example/api/health
```

Aturan:

- Migrasi harus kompatibel mundur (tambah kolom nullable dulu).
- Backup DB sebelum migrasi yang mengubah data.
- Rilis di luar jam promo; tag setiap rilis.
- Rollback: checkout tag sebelumnya + restore DB hanya jika migrasi merusak data.

## systemd

**App** (`/etc/systemd/system/techdwikuntoro.service`):

```ini
[Unit]
Description=TechDwiKuntoro Next.js
After=network.target postgresql.service

[Service]
Type=simple
User=techdwikuntoro
Group=techdwikuntoro
WorkingDirectory=/opt/techdwikuntoro
EnvironmentFile=/etc/techdwikuntoro/techdwikuntoro.env
ExecStart=/usr/bin/node .next/standalone/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/log/techverse /var/backups/techdwikuntoro
StandardOutput=append:/var/log/techdwikuntoro/app.log
StandardError=append:/var/log/techdwikuntoro/app.log

[Install]
WantedBy=multi-user.target
```

**Worker** (`techdwikuntoro-worker.service`): `ExecStart=/usr/bin/node scripts/worker.js`, unit sama. Worker hanya satu instance; jangan scale horizontal tanpa lock DB.

## Caddy

```caddy
techverse.example {
    encode gzip zstd

    handle /api/* {
        reverse_proxy 127.0.0.1:3000
    }
    handle {
        reverse_proxy 127.0.0.1:3000
    }

    header {
        Strict-Transport-Security "max-age=15552000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
}
```

- Webhook Midtrans: `https://techdwikuntoro.example/api/webhooks/midtrans`.
- Jangan mengekspos port 3000/5432.
- Preview publik boleh dari domain R2/CDN terpisah; file produk tidak.

## PostgreSQL

```bash
sudo -u postgres createuser techdwikuntoro --pwprompt
sudo -u postgres createdb techdwikuntoro -O techverse
```

- `listen_addresses = 'localhost'`; autentikasi scram.
- Connection pool Prisma default; satu app + worker, set `connection_limit=10` per proses.
- Backup harian 02:00:

```bash
pg_dump -Fc techverse > /var/backups/techdwikuntoro/techdwikuntoro-$(date +%F).dump
```

- Enkripsi dengan `age`/`gpg`, unggah ke object storage, retensi 30 harian + 12 bulanan.
- Restore drill bulanan: `pg_restore -d techdwikuntoro_test`, jalankan app, cek 5 order terakhir.
- `pg_dump` bukan WAL archiving; RPO 24 jam. Jika perlu RPO rendah, tambah WAL archiving (fase 2).

## Cloudflare R2

- Bucket private; public access mati.
- CORS: hanya `https://techdwikuntoro.example`, metode `GET,PUT,HEAD`, header `Content-Type`.
- Lifecycle: hapus multipart tidak selesai setelah 1 hari; file yatim > 24 jam dibersihkan job.
- API token khusus server, izin minimal untuk bucket itu.
- Preview publik disimpan di bucket/CDN terpisah, bukan bucket produk.

## Email (Resend)

1. Verifikasi domain, pasang SPF, DKIM, DMARC (`p=none` awal, naikkan setelah stabil).
2. `EMAIL_FROM` memakai domain toko.
3. Template transaksional tidak memakai unsubscribe; newsletter memakai.
4. Bounce/complaint webhook (opsional) menandai email gagal.
5. Pantau kuota; jika habis, email job `failed` dan admin bisa kirim manual.

## Midtrans

1. Daftar akun bisnis, lengkapi data.
2. Set Notification URL ke `/api/webhooks/midtrans`.
3. Aktifkan metode yang diinginkan (QRIS, VA, e-wallet, kartu).
4. Sandbox UAT → production dengan nominal kecil.
5. Pastikan `MIDTRANS_IS_PRODUCTION=true` dan Snap base URL production.
6. Simpan bukti verifikasi di tempat aman, bukan repo.

## Monitoring and logs

- Uptime check `/api/health` tiap 5 menit (DB, storage, worker heartbeat).
- Log app/worker di `/var/log/techdwikuntoro/`, logrotate 14 hari.
- Alert: health gagal 3×, DB > 80% disk, backup gagal, email failed > 10/jam, orphan payment baru, R2 error.
- Tidak ada APM berbayar; tambah Sentry fase 2 bila perlu.
- Dashboard admin "Perlu tindakan" adalah alat operasional harian.

## Security hardening

- Firewall: 22 (batasi IP), 80, 443; PostgreSQL/Node localhost.
- SSH key only, `fail2ban`, `unattended-upgrades`.
- User `techverse` tanpa sudo; deploy user terpisah.
- `ProtectSystem=strict` di systemd; uji `ReadWritePaths`.
- Database permission ketat; backup terenkripsi.
- Jangan menjalankan app sebagai root.
- Rotasi secret minimal 90 hari.

## Go-live checklist

- [ ] Domain + HTTPS aktif; HTTP redirect.
- [ ] Migrasi production sukses; seed toko/admin selesai.
- [ ] Password admin diganti; `SEED_ADMIN_PASSWORD` dikosongkan.
- [ ] Midtrans production + webhook test notification sukses.
- [ ] R2 bucket private; upload/unduh nyata diuji.
- [ ] Resend domain terverifikasi; receipt masuk inbox (bukan spam).
- [ ] 3 produk nyata publish dan bisa dibeli.
- [ ] Langganan bulanan/tahunan bisa dibeli dan memberi akses.
- [ ] Refund penuh mencabut akses.
- [ ] Backup + restore drill lulus.
- [ ] Monitoring health + alert aktif.
- [ ] Kebijakan lisensi/refund/privasi tampil.
- [ ] Admin/support dilatih (upload, refund, grant manual).
- [ ] Rollback tag sebelumnya diketahui.

## Capacity and cost

- Satu VPS menangani ± 20 checkout/menit dan ratusan pembaca; bottleneck utama adalah Midtrans dan upload file.
- R2 menangani bandwidth file; server hanya presign.
- Perkiraan biaya/bulan (verifikasi): VPS Rp150–300rb, domain Rp150rb/tahun, R2 sesuai pemakaian, Resend gratis/berbayar kecil, Midtrans per transaksi. Angka ini bukan penawaran.
- Jika order > 50rb/bulan atau butuh auto-renew, pertimbangkan upgrade DB/queue, bukan mengubah arsitektur total.

## Rollback

1. Deploy tag sebelumnya.
2. Restart app + worker.
3. Jika migrasi tidak kompatibel, restore dump sebelum migrasi.
4. Cek health + satu order uji.
5. Catat insiden.
