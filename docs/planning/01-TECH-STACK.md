# 01 — Tech Stack

## Required stack

| Layer | Choice | Responsibility |
|---|---|---|
| Framework | Next.js 15 App Router + React 19 | Storefront SSR, admin, API route handlers |
| Language | TypeScript 5 (strict) | Seluruh kode |
| Styling | Tailwind CSS 4 + shadcn/ui | Token desain, komponen aksesibel |
| Forms | React Hook Form + Zod | Validasi klien, schema sama dengan server |
| Database | PostgreSQL 16 | Transaksi order, entitlement, langganan |
| ORM | Prisma 6 | Schema, migrasi, query type-safe |
| Auth | Session cookie + Argon2id | Login customer/admin, role |
| Payment | Midtrans Snap | Pembayaran satuan dan invoice langganan |
| File storage | Cloudflare R2 (S3-compatible) | File privat, presigned URL |
| Email | Resend (utama) / SMTP fallback | Receipt, download, verifikasi, reminder |
| Search | PostgreSQL `pg_trgm` | Pencarian judul/deskripsi |
| Background job | Tabel `Job` + `node-cron` | Email, reminder, expiry, rekonsiliasi |
| Logging | Pino | Log JSON, redaksi PII |
| Test | Vitest + Testing Library + Playwright | Unit, komponen, E2E |
| Deploy | VPS Ubuntu 24.04 + Caddy + systemd | Satu server, Postgres lokal |
| CDN | Cloudflare di depan domain (opsional) | Cache gambar/preview, TLS |

## Reference architectures

Riset DeepWiki pada 8 Desember 2026. DeepWiki adalah sumber sekunder buatan AI; pola yang diambil, bukan kode. Detail yang meragukan ditandai **verify during implementation**.

| Repo | DeepWiki | What we took | Adopt / adapt / reject |
|---|---|---|---|
| antiwork/gumroad | https://deepwiki.com/antiwork/gumroad | `Purchase` sebagai entitlement, library pasca-beli, unique download link + signed/expiring stream, license key sebagai mekanisme terpisah, full refund mencabut akses sedangkan partial refund tidak | **Adopt** model entitlement + library + revoke-on-full-refund. **Adapt** ke order/entitlement Midtrans. **Reject** payout, risk management, dan kompleksitas multi-kreator |
| bagisto/bagisto | https://deepwiki.com/bagisto/bagisto | Downloadable product: link terpilih, purchased-link per order item, hitungan unduhan, download ditolak jika invoice belum dibayar/pending/expired, ownership check customer + link | **Adopt** download counter + ownership + status check. **Adapt** ke PostgreSQL/Prisma. **Reject** tipe produk fisik, invoice/shipment, RMA |
| saleor/saleor | https://deepwiki.com/saleor/saleor | `is_shipping_required = false` untuk produk non-fisik; alur checkout → payment → fulﬁllment; fitur digital legacy sudah dihapus (token + counter) | **Adopt** pemisahan checkout/order/payment. **Reject** GraphQL, warehouse, dan model digital lama |
| medusajs/medusa | https://deepwiki.com/medusajs/medusa | Cart → order → payment module; order state dan fulfillment terpisah; workflow idempoten; refund sebagai record terpisah | **Adopt** pemisahan cart/order/payment/refund dan idempotensi webhook. **Reject** workflow engine, module links, multi-region pricing |

**Yang tidak diambil:** multi-vendor, payout, Stripe/GraphQL, workflow engine, multi-warehouse, dan model langganan auto-charge kompleks. Untuk satu operator, semua itu menambah biaya tanpa manfaat.

### Architecture decision

```mermaid
flowchart LR
    subgraph Browser
        S[Storefront<br/>Next.js SSR]
        A[Admin<br/>/admin]
    end

    subgraph Server["Next.js + worker (satu VPS)"]
        R[Route handlers / Server Actions]
        ENT[Entitlement & access]
        PAY[Payment service]
        JOB[Job worker]
    end

    PG[(PostgreSQL)]
    R2[(Cloudflare R2<br/>private)]
    MT[Midtrans Snap]
    MAIL[Resend / SMTP]

    S --> R
    A --> R
    R --> ENT
    R --> PAY
    R --> PG
    ENT --> PG
    PAY --> PG
    PAY --> MT
    MT -->|webhook| R
    R -->|presigned PUT/GET| R2
    JOB --> PG
    JOB --> MAIL
    JOB -->|reconcile| MT
```

**Why this shape:**

- Next.js memberi SSR untuk SEO halaman produk dan kecepatan first paint, sambil tetap satu proses dengan API.
- PostgreSQL menangani transaksi order/entitlement dan laporan tanpa service tambahan.
- File tidak pernah lewat aplikasi pada unduhan normal: aplikasi hanya memberi signed URL R2, sehingga bandwidth server kecil.
- Entitlement eksplisit membuat refund, langganan, dan bundle punya satu titik kebenaran.
- Worker berbagi kode domain, job persisten di DB, restart tidak menghilangkan email/reminder.
- Tanpa Redis/queue eksternal; volume satu toko tidak membutuhkannya.

## Keep dependencies lean

- Tidak ada state manager global; React Server Components + TanStack Query untuk bagian interaktif.
- Tidak ada UI kit kedua di samping shadcn/ui.
- Tidak ada ORM kedua; laporan memakai `$queryRaw` dengan parameter binding.
- Tidak ada library chart berat; laporan memakai tabel + CSS bar sederhana.
- Setiap paket baru harus: dipelihara, punya types, lisensi permisif, tidak menambah service runtime.

## Project layout

```text
techverse/
├─ src/
│  ├─ app/
│  │  ├─ (store)/                 # home, kategori, produk, koleksi, search
│  │  ├─ (checkout)/              # cart, checkout, pembayaran, sukses
│  │  ├─ (account)/               # login, register, library, pesanan, langganan
│  │  ├─ admin/                   # dashboard, produk, pesanan, dll
│  │  ├─ download/[token]/        # route unduhan
│  │  └─ api/                     # route handlers publik, webhook, admin
│  ├─ components/
│  │  ├─ store/                   # hero, product-card, category-strip
│  │  ├─ checkout/                # cart, summary, payment
│  │  └─ ui/                      # shadcn
│  ├─ lib/
│  │  ├─ auth/                    # session, password, role
│  │  ├─ commerce/                # cart, pricing, coupon, order
│  │  ├─ access/                  # entitlement, download grant
│  │  ├─ payments/                # midtrans adapter
│  │  ├─ storage/                 # R2 adapter
│  │  ├─ email/                   # provider + templates
│  │  └─ jobs/                    # worker, handlers
│  ├─ server/                     # services, repositories
│  └─ styles/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ e2e/
├─ scripts/
├─ Caddyfile
└─ package.json
```

## Development commands (target)

```bash
npm install
npm run dev                 # Next.js :3000 + worker
npm run build
npm run start
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run db:migrate
npm run db:seed
npm run db:studio
npm run worker              # proses worker terpisah di production
```

## Versions and external limits

- Kunci versi aktual saat implementasi; commit lockfile.
- Batas Midtrans (minimum transaksi, biaya, masa berlaku Snap, metode aktif), R2 (ukuran file, biaya egress), Resend (kuota/domain verifikasi), dan PostgreSQL VPS **verify during implementation**.
- Asumsi: Node.js 22 LTS, PostgreSQL 16, R2 bucket private, domain dengan akses DNS.
