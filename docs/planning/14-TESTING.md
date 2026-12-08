# 14 — Testing

## Strategy

Uji uang, akses, dan file lebih dulu. UI diuji untuk alur yang menghasilkan pendapatan. Tidak ada target coverage angka; targetnya: setiap invariant di `05`, `06`, dan `07` punya test.

| Layer | Tool | Cakupan | Target |
|---|---|---|---|
| Unit | Vitest | pricing, kupon, entitlement, grace, license, template email | 60–90 |
| Integration | Vitest + Supertest/route handler + Postgres test DB | checkout, webhook, fulfillment, refund, subscription, claim | 50–70 |
| Komponen | Testing Library | form checkout, cart, library | 15–20 |
| E2E | Playwright | alur beli, langganan, library, admin | 12–16 |
| Manual UAT | checklist | Midtrans sandbox, R2, Resend, video | sebelum go-live |

## Test database

- Setiap suite membuat database Postgres sementara (schema `test_<random>`) atau container sekali per run; migrasi Prisma dijalankan, lalu drop.
- Tidak memakai DB development/production.
- Test yang menulis berjalan serial; test baca boleh paralel.
- Seed minimal: 1 admin, 1 customer, 1 kategori, 2 produk (download & software), 1 plan.

## Unit tests (wajib)

**Pricing & coupon**

- Persen: 10% dari 149.000 = 14.900; pembulatan floor.
- Fixed lebih besar dari subtotal → diskon = subtotal, total 0.
- Minimal belanja tidak terpenuhi → invalid.
- Kupon kadaluarsa/kuota habis → invalid.
- Scope produk/kategori: produk di luar scope tidak dapat diskon.
- Total tidak pernah negatif.

**Entitlement access**

- Order fulfilled → akses; refund penuh → tidak; refund sebagian → tetap.
- Subscription active → produk included; excluded → tidak.
- Grace 3 hari: hari ke-2 masih akses, hari ke-4 tidak.
- Entitlement manual → akses; revoke → tidak.
- Bundle → akses ke semua included.

**Download grant**

- TTL lewat → ditolak.
- `downloadsUsed == max` → ditolak.
- Grant revoked → ditolak.
- Grant valid + entitlement dicabut → ditolak.

**Subscription dates**

- Aktivasi baru: periodEnd = now + 30/365.
- Perpanjangan saat aktif: periodEnd lama + interval.
- Perpanjangan saat expired: now + interval.
- Cancel at period end: akses sampai periodEnd.
- Expiry setelah grace.

**License**

- Format key valid, unik, tanpa karakter ambigu.
- Verifikasi key benar/salah/revoked.
- Instance sama tidak menambah aktivasi.
- Instance baru saat penuh → activation_limit.

**Email template**

- Semua placeholder terisi; tidak ada `undefined`.
- Tautan memakai base URL production/test.
- Unsubscribe ada di email marketing, tidak di transaksional.

## Integration tests

1. `POST /api/cart/items` menambah produk; duplikat tidak menambah quantity.
2. Login menggabungkan cart guest.
3. `POST /api/checkout/orders` membuat order pending + payment + Snap (fake).
4. Idempotency key sama mengembalikan order yang sama.
5. Harga berubah → `PRICE_CHANGED`.
6. Kupon kuota habis → `COUPON_EXHAUSTED`, total tanpa diskon.
7. Webhook valid → order fulfilled, entitlement + grant + license dibuat.
8. Webhook duplikat 3× → tetap satu entitlement, satu email job.
9. Signature salah → 401.
10. Amount beda → `needsReview`, tanpa entitlement.
11. Webhook setelah expired → orphan + refund requested, tanpa akses.
12. Refund penuh → entitlement/grant/license revoked.
13. Refund sebagian → akses tetap; total refund melebihi payment ditolak.
14. Guest order + register email sama → order diklaim.
15. Library download membuat grant dan redirect (mock R2).
16. Grant expired/limit → 410.
17. Subscription purchase → active + access included.
18. Perpanjangan aktif → periodEnd bertambah dari tanggal lama.
19. Cancel at period end → akses sampai akhir.
20. Expiry worker → status expired setelah grace.
21. License verify valid/revoked/limit.
22. Support tidak bisa refund; admin bisa.
23. Admin publish produk tanpa file → 422.
24. File presign + commit menyimpan checksum; objectKey tidak muncul di API publik.

## E2E scenarios (Playwright)

1. **Beli satuan guest (fake Midtrans):** home → produk → cart → checkout → bayar → sukses → unduh.
2. **Beli via akun:** register → verifikasi (token test) → beli → library → unduh ulang.
3. **Klaim guest:** beli guest → register email sama → library menampilkan pembelian.
4. **Kupon:** terapkan kupon valid, total berubah; kupon invalid ditolak.
5. **Harga berubah:** ubah harga di admin saat checkout → modal total baru.
6. **Langganan:** beli plan → library menampilkan produk included; produk excluded tidak muncul.
7. **Perpanjangan:** aktif → beli lagi → periodEnd bertambah.
8. **Langganan expired:** waktu dimajukan → akses berhenti, CTA perpanjang.
9. **Course:** lesson preview bisa dibuka tanpa beli; lesson lain terkunci; setelah beli bisa dibuka.
10. **License:** beli software → key tampil → verifikasi lewat API → aktivasi bertambah.
11. **Refund:** admin refund penuh → library pelanggan menampilkan akses berakhir.
12. **Admin upload:** buat produk, presign (mock), commit, publish → muncul di home.
13. **Admin grant manual:** order gagal fulfill → grant manual → pelanggan bisa unduh.
14. **Mobile 390×844:** alur beli selesai tanpa horizontal scroll.

## Mocks and fakes

- **Midtrans:** server fake dengan endpoint create + status; test mengirim webhook bertanda tangan.
- **R2:** fake S3 (MinIO lokal atau nock) untuk presign/HEAD/GET; signed URL diverifikasi, bukan diunduh nyata.
- **Email:** fake provider yang menyimpan payload; test memeriksa template dan tautan.
- **Video:** URL contoh; tidak memanggil YouTube/Vimeo.
- **Waktu:** fake timer untuk order expiry, grant TTL, subscription grace, reminder.

## Fixtures

- `makeProduct({kind, price, included})`, `makeOrder({status})`, `makeEntitlement`, `makeSubscription`.
- Tanggal relatif `now` (mis. periodEnd = now + 30 hari), bukan tanggal hardcode.
- Nomor/email fiktif; tidak ada data pelanggan nyata.
- File dummy kecil (1KB) untuk upload test.

## Critical journeys (wajib)

1. Pelanggan bisa membeli dan mengunduh tanpa bantuan.
2. Webhook memenuhi order tepat sekali.
3. Refund penuh mencabut akses; sebagian tidak.
4. Langganan memberi dan menghentikan akses sesuai periode.
5. License key bisa diverifikasi dan dicabut.
6. Admin bisa publish produk dan melihat order.
7. Email gagal tidak memblokir unduhan.
8. File tidak bisa diakses tanpa grant.

## Quality gates

Setiap phase selesai hanya jika:

- `npm run lint` bersih.
- `npm run typecheck` bersih.
- `npm test` hijau.
- `npm run test:e2e` hijau untuk skenario terdampak.
- `npm run build` sukses.
- Tidak ada `console.log` di kode produksi.
- Coverage baris ≥ 70% untuk `src/lib/commerce`, `access`, `payments`.

CI: `npm ci` → lint → typecheck → test → build → e2e (fake providers).

## Manual UAT sebelum go-live

- [ ] Midtrans sandbox: QRIS/VA sukses, webhook masuk, order fulfilled, email terkirim.
- [ ] Midtrans sandbox: pembayaran gagal/expired, order tetap pending lalu expired.
- [ ] R2 nyata: upload file 100MB, unduh via grant, signed URL expire.
- [ ] Resend nyata: receipt, verifikasi, reset, reminder langganan.
- [ ] Beli dari 3 perangkat (Android Chrome, iOS Safari, desktop).
- [ ] Course video embed berfungsi; lesson terkunci tidak membocorkan URL.
- [ ] Refund penuh → akses berhenti; refund sebagian → tetap.
- [ ] Restore backup di mesin lain.

## Non-functional checks

- Home LCP < 2,5 detik pada 4G; halaman produk < 3 detik.
- Checkout API p95 < 500ms (tanpa Midtrans).
- Webhook → email job < 5 detik; email terkirim < 60 detik.
- 50 checkout paralel tidak menghasilkan order/entitlement dobel.
- DB setelah 10.000 order < 2GB.
- axe tidak menemukan pelanggaran serious/critical pada home, produk, checkout, library.
- File 500MB upload berhasil (uji sekali).

## What not to test

- API internal Midtrans/R2/Resend secara langsung.
- Pixel-perfect screenshot; cukup visual check utama.
- DRM/piracy (tidak ada di MVP).
- Semua kombinasi kategori × filter; cukup boundary.
