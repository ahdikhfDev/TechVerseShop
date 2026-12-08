# Acceptance Checklist

Ringkasan kecocokan implementasi dengan 18 dokumen perencanaan. Status diuji pada 9 Desember 2026 di lingkungan lokal (Windows, Node 22, PostgreSQL 16 embedded).

| Area | Kriteria | Status | Bukti / catatan |
| --- | --- | --- | --- |
| Stack | Next.js 15 App Router, React 19, TS strict | ✅ | `package.json`, `tsconfig`, build |
| Stack | Tailwind 4, komponen shadcn-style | ✅ | `src/app/globals.css`, `src/components/ui` |
| Stack | PostgreSQL 16 + Prisma 6 | ✅ | `prisma/schema.prisma`, migrasi, seed |
| Design | Palet & font sesuai brief, UI Bahasa Indonesia | ✅ | Screenshot storefront |
| Katalog | Pencarian, filter, sorting, pagination | ✅ | `/produk`, `src/lib/catalog.ts` |
| Katalog | Kategori, koleksi, banner | ✅ | `/kategori`, `/koleksi`, admin |
| Produk | Preview, deskripsi, FAQ, bundle, course, lisensi | ✅ | `/produk/[slug]` |
| Cart | Tamu + akun, merge saat login, kupon | ✅ | `/api/cart`, `mergeGuestCart` |
| Checkout | Guest & akun, idempotency, proteksi harga | ✅ | `/api/checkout`, `createOrder` |
| Pembayaran | Midtrans Snap + webhook signature | ✅ (mock live) | `src/lib/payments`, webhook route; live key belum diuji |
| Pembayaran | Pembayaran ganda/orphan, rekonsiliasi | ✅ | `applyPaymentStatus`, worker |
| Fulfillment | Entitlement, bundle, email, grant | ✅ | `fulfillOrderTx`, E2E order |
| Download | File privat, presign/signature, batas unduhan | ✅ | `/api/download`, `/api/storage/local` |
| Lisensi | Key unik, aktivasi perangkat, verify, revoke | ✅ | `src/lib/commerce/licenses.ts`, E2E |
| Course | Modul, lesson, progres | ✅ | `/library/[slug]`, E2E |
| All-Access | Plan bulanan/tahunan, verifikasi email, grace, cancel | ✅ | `/all-access`, `/api/checkout/subscription` |
| Library | Pembelian, All-Access, lisensi, unduhan ulang | ✅ | `/library` |
| Akun | Register, verifikasi, reset, profil, password | ✅ | `/masuk`, `/daftar`, API |
| Akun | Riwayat pesanan & invoice | ✅ | `/akun`, `/order/[number]/invoice` |
| Admin | Dashboard, produk/upload/publish | ✅ | `/admin`, editor, upload API |
| Admin | Pesanan, refund, entitlement, grant | ✅ | `/admin/pesanan`, `/admin/refund` |
| Admin | Langganan, lisensi, pelanggan | ✅ | halaman admin terkait |
| Admin | Kupon, koleksi, banner | ✅ | halaman admin terkait |
| Admin | Laporan + CSV, email, audit, settings | ✅ | `/admin/laporan`, `/admin/email`, `/admin/audit`, `/admin/pengaturan` |
| Email | Template HTML, antrean, retry | ✅ | `src/lib/email`, worker |
| Worker | Job table, retry, expire, reminder | ✅ | `src/lib/jobs.ts`, cron endpoint |
| Keamanan | Argon2id, hash token, CSRF, origin, rate limit | ✅ | `src/lib/auth`, `src/lib/api.ts` |
| Keamanan | Audit log aksi admin | ✅ | `src/lib/audit.ts` |
| Database | 32 model, enum Inggris, unique constraints | ✅ | schema + migrasi |
| Testing | Unit + integrasi + E2E utama | ✅ | `npm test`, `scripts/e2e-check.mjs` |
| Deployment | Panduan env, R2, Midtrans, Resend, worker | ✅ | `docs/deployment.md` |
| Scope | Tanpa review/rating, wishlist, affiliate, DRM, multi-vendor, auto-charge | ✅ | Tidak diimplementasikan |

## Gap yang disengaja / perlu tindakan go-live

1. **Live provider** — Midtrans, R2, dan Resend belum diuji dengan kredensial asli. Jalur kode tersedia; uji di sandbox/staging sebelum produksi.
2. **Refund Midtrans** — proses refund di aplikasi mencatat keputusan dan mencabut akses; transfer dana dilakukan manual di dashboard Midtrans. Otomasi API refund dapat ditambahkan di `processRefund`.
3. **Rate limit** — in-memory, cocok single instance. Multi-instance sebaiknya memakai Redis/edge limiter.
4. **Worker** — single instance memakai proses worker; multi-instance/serverless memakai `/api/worker/tick`.
5. **Download multi-file** — UI menampilkan semua file default release; grant default memakai file pertama, file lain dapat diunduh dengan parameter `file` pada halaman unduhan.
6. **Pencarian** — menggunakan `pg_trgm` + ILIKE; bukan semantic search.
