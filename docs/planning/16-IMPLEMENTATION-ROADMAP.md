# 16 — Implementation Roadmap

Build in small phases. Keep the app runnable at the end of every phase. Setiap fase punya Definition of Done yang bisa diuji; estimasi untuk satu developer, bukan janji. Total perkiraan 30–38 hari kerja.

## Phase 0 — Repository safety (0,5 hari)

- Periksa folder kerja; jangan menimpa file user.
- `git init`, `.gitignore` (node_modules, .next, .env, uploads, *.dump).
- Commit dokumen planning + README repo.
- `.env.example` lengkap dari `15`.
- Tag `baseline`.

**DoD:** repo bersih, baseline ter-tag, tidak ada secret.

## Phase 1 — Foundation (3–4 hari)

- Scaffold Next.js 15 + TypeScript + Tailwind + shadcn; token `02`.
- Prisma + PostgreSQL; migrasi schema inti (User, Session, Product, Category, ProductPrice, Order, OrderItem, Payment).
- Auth admin/customer: register, login, logout, me, verifikasi email, reset.
- Layout storefront + admin shell; halaman 404/500.
- Health check; Pino; error middleware; rate limit dasar.
- Vitest + Playwright terpasang; 1 test per layer.

**DoD:** login admin dan customer berhasil; migrasi + seed jalan; health 200; build/lint/test hijau.

## Phase 2 — Katalog & storefront (4–5 hari)

- Schema produk lengkap: media, release, file, FAQ, tag, koleksi, banner.
- Home sesuai `02`: header, hero, kategori, trending, trust, editorial, promo/newsletter.
- Listing kategori, pencarian, filter, sort, pagination.
- Detail produk: galeri, harga, buy box, isi paket, FAQ, related.
- Seed 3 produk dummy (development).
- Unit test search/filter/pricing; E2E buka home → produk.

**DoD:** home dan detail tampil dari DB; pencarian/filter benar; produk tanpa cover/file tersembunyi; E2E katalog hijau.

## Phase 3 — Cart, checkout, Midtrans (4–5 hari)

- Cart server + drawer + merge guest/login.
- Kupon: schema, validasi, perhitungan.
- Checkout guest/akun: form, quote, order creation, idempotency.
- Midtrans adapter: create Snap, status, signature.
- Webhook + payment state + rekonsiliasi.
- Halaman pembayaran, sukses, order access guest.
- Unit test total/kupon; integration test order + webhook.

**DoD:** order sandbox bisa dibuat dan dibayar; webhook mengubah payment; order expired; amount beda ditolak; tidak ada order dobel.

## Phase 4 — Fulfillment & download (3–4 hari)

- Entitlement + DownloadGrant + DownloadEvent.
- Fulfillment dalam transaksi setelah webhook.
- R2 adapter: presign PUT/GET, HEAD, checksum.
- Route `/download/:token` + signed redirect + batas unduhan.
- Halaman sukses menampilkan tombol unduh.
- Admin presign/commit file; rilis versi.
- Integration test grant expired/limit/revoked; bucket private.

**DoD:** pembelian menghasilkan akses; file tidak bisa diakses tanpa grant; batas unduhan bekerja; refund penuh (belum UI) mencabut grant.

## Phase 5 — Akun, library, email (4–5 hari)

- Email adapter (Resend/SMTP) + template receipt, download, verifikasi, reset.
- Library: pembelian, unduh ulang, invoice.
- Klaim order guest saat register.
- Halaman akun/pengaturan.
- Job email + retry + email log admin.
- E2E beli guest → klaim → library → unduh ulang.

**DoD:** email terkirim (mode test); library menampilkan pembelian; guest bisa klaim; email gagal tidak menghilangkan akses.

## Phase 6 — Langganan All-Access (3–4 hari)

- Plan + halaman pricing + checkout langganan (wajib login/verified).
- Subscription activation, renewal, grace, expiry worker.
- Access check untuk produk included/excluded.
- Library tab langganan + cancel at period end.
- Reminder H-3/H-1 via job.
- Admin daftar/extend/cancel.
- Integration test aktivasi/perpanjangan/expiry/cancel.

**DoD:** langganan sandbox aktif; akses hanya produk included; perpanjangan menambah dari periodEnd lama; expiry setelah grace menghentikan akses.

## Phase 7 — Course, license, admin lengkap (4–5 hari)

- Course: modul, lesson, preview, progress.
- License: issuance, halaman key, endpoint verify, aktivasi, revoke.
- Admin produk lengkap (editor, publish validation, media, FAQ, SEO).
- Admin order detail, refund penuh/sebagian, grant manual, resend email.
- Koleksi, banner, kupon, customer, laporan dasar.
- Audit log.
- E2E course + license + refund.

**DoD:** course terkunci benar; license valid/revoked bekerja; refund penuh mencabut akses; admin bisa menerbitkan produk tanpa developer.

## Phase 8 — Hardening, UAT, go-live (3–4 hari)

- Semua quality gate `14` hijau.
- Security checklist `12`; CSP; rate limit; sanitasi rich text.
- Backup + restore drill; monitoring; logrotate.
- Deploy VPS + Postgres + R2 + Resend + Midtrans production.
- UAT manual: beli, langganan, refund, course, license, mobile.
- Latih admin/support; tulis runbook 1 halaman.
- Tag `v1.0.0`.

**DoD:** pembelian production nyata berhasil (uang masuk, akses, email), langganan aktif, refund mencabut akses, backup berjalan.

## Dependency order

```text
0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8
             │     │
             │     └── 5 butuh 4 (grant) + 3 (order)
             └── 4 butuh 3 (payment) dan 2 (file)
```

Jangan mulai langganan (6) sebelum fulfillment satuan (4) stabil: satu bug entitlement akan menggandakan kerugian.

## Implementation discipline

- Backup/git checkpoint sebelum fase dan sebelum migrasi.
- Jangan menulis ulang kode yang berjalan tanpa alasan.
- Uang, akses, dan file: setiap perubahan disertai test.
- Jangan menandai "selesai" untuk UI statis yang belum terhubung data.
- Jika dokumen bertentangan dengan kenyataan, catat dan minta keputusan; jangan menebak.
- Jangan menambah Redis/queue/microservice tanpa persetujuan.

## Instructions for the AI coding agent

1. **Audit dulu:** baca 00–15, periksa folder, pastikan tidak menimpa kode user.
2. **Backup:** commit/zip sebelum fase 1 dan sebelum setiap migrasi.
3. **Ikuti stack:** Next.js/Postgres/Prisma/R2/Midtrans; jangan mengganti tanpa persetujuan.
4. **Jaga enum dan kontrak** persis seperti `10` dan `11`; perubahan memperbarui dokumen terkait.
5. **Bangun vertical slice:** jangan membuat semua backend lalu semua UI.
6. **Uji uang/akses/file lebih dulu**; jangan mengandalkan UI.
7. **Jangan memakai file/produk asli** di test; pakai dummy.
8. **Jangan mengklaim selesai** tanpa `npm test`, build, dan UAT provider.
9. **Laporkan:** fase, file berubah, test, yang belum bisa diuji, risiko.
