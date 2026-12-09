# 17 — Acceptance Criteria

Daftar selesai untuk MVP. Centang hanya setelah terbukti di build yang sama dengan yang dirilis. Tidak ada "hampir selesai".

## Product & design

- [ ] Home mempertahankan struktur referensi: header dua baris, search, kategori pil, hero merah, kategori, trending, trust strip, editorial, promo/newsletter, footer.
- [ ] Logo/nama TechDwiKuntoro dan tagline "Discover. Shop. Upgrade." tampil.
- [ ] Warna utama `#C60108`, ink `#101010`, latar `#F4F4F6`; tidak ada warna aksen baru.
- [ ] Judul memakai Poppins, body Inter; harga `Rp149.000`.
- [ ] Tidak ada klaim "gratis", "terjual 10rb", atau rating fiktif.
- [ ] Halaman publik bisa dipakai di 390×844 tanpa horizontal scroll.
- [ ] Semua tombol/ikon punya label aksesibel dan target ≥ 44px.
- [ ] Status tidak hanya dibedakan warna.
- [ ] Preview publik bisa dibuka tanpa login.
- [ ] Halaman 404/500/403 sesuai desain.

## Katalog

- [ ] Home menampilkan banner aktif, 5 kategori, 8 produk trending, 5 koleksi.
- [ ] Listing menampilkan filter kind, kategori, tag, harga; sort terbaru/populer/harga.
- [ ] Pencarian minimal 2 karakter; hasil kosong memberi saran.
- [ ] Detail produk menampilkan galeri, harga, harga coret, lisensi, isi paket, format, versi, FAQ, related.
- [ ] Produk `draft`/`archived` tidak muncul di publik dan tidak bisa dibeli.
- [ ] Produk tanpa cover/file/lesson valid tidak bisa publish.
- [ ] Harga produk tersimpan per currency; checkout non-IDR ditolak di v1.
- [ ] Bundle menampilkan daftar produk included.
- [ ] Course menampilkan modul/lesson; lesson preview bisa dibuka tanpa beli.
- [ ] Lesson terkunci tidak membocorkan URL video/konten.
- [ ] Jumlah Terjual dihitung dari order fulfilled.
- [ ] SEO: title/description/canonical/OG per produk; sitemap berisi produk publish.

## Cart & checkout

- [ ] Tambah produk membuat cart server; produk sama tidak menambah quantity.
- [ ] Login menggabungkan cart guest tanpa kehilangan item.
- [ ] Kupon valid mengubah total; kupon invalid/expired/kuota habis ditolak.
- [ ] Diskon tidak pernah membuat total negatif.
- [ ] Checkout guest menerima email + nama; tidak meminta alamat/ongkir.
- [ ] Checkout membuat order `pending_payment` + payment + Snap dalam satu alur.
- [ ] Idempotency key sama tidak membuat order kedua.
- [ ] Harga berubah saat checkout menghasilkan `PRICE_CHANGED` dan total baru.
- [ ] Order kedaluwarsa 60 menit dan menjadi `expired`.
- [ ] Guest bisa membuka order dengan nomor + email; email salah tidak membocorkan order.
- [ ] Invoice HTML bisa dicetak dan memuat item/total/status.

## Pembayaran

- [ ] Snap dibuat dengan order ID dan amount = total order.
- [ ] Webhook valid mengubah payment `paid` dan order `fulfilled` tepat sekali.
- [ ] Webhook duplikat tidak menggandakan entitlement/email.
- [ ] Signature salah → 401 tanpa perubahan.
- [ ] Amount beda → `needsReview`, tanpa akses.
- [ ] Pembayaran setelah expired → `isOrphan`, refund `requested`, tanpa akses.
- [ ] Pembayaran ganda ditandai `isDuplicate`.
- [ ] Rekonsiliasi 10 menit memenuhi order yang webhook-nya hilang.
- [ ] Refund penuh mencabut entitlement/grant/license; order `refunded`.
- [ ] Refund sebagian mempertahankan akses; order `partially_refunded`.
- [ ] Total refund tidak bisa melebihi payment.
- [ ] Chargeback diperlakukan seperti refund penuh.
- [ ] Tidak ada server key/card data di browser/log.

## Digital delivery

- [ ] Bucket R2 private; URL produk tanpa grant gagal.
- [ ] Fulfillment membuat entitlement dan download grant.
- [ ] Email download berisi token 72 jam, maksimal 5 unduhan.
- [ ] Library membuat grant 10 menit/1 unduhan dan berhasil redirect ke R2.
- [ ] Grant expired/limit/revoked menghasilkan 410/403, bukan file.
- [ ] Setiap unduhan tercatat (grant, file, IP, UA).
- [ ] Grant tidak bisa dipakai setelah refund penuh.
- [ ] File versi terbaru dipakai saat unduh; admin bisa menandai rilis rusak.
- [ ] `objectKey`/signed URL tidak pernah tampil di API publik/HTML.

## Langganan

- [ ] Halaman All-Access menampilkan plan bulanan/tahunan dan benefit.
- [ ] Langganan wajib akun + email verified.
- [ ] Pembayaran plan membuat subscription `active` dengan periodEnd benar.
- [ ] Akses hanya untuk produk `includedInSubscription`.
- [ ] Produk yang dikecualikan tidak muncul di library langganan.
- [ ] Perpanjangan aktif menambah periodEnd dari tanggal lama, bukan now.
- [ ] Perpanjangan setelah expired memulai periode baru dari now.
- [ ] Cancel at period end tetap memberi akses sampai periodEnd.
- [ ] Expiry setelah grace 3 hari menghentikan akses.
- [ ] Reminder H-3/H-1 terkirim sekali per periode.
- [ ] Admin bisa extend manual dengan alasan + audit.
- [ ] Auto-charge tidak berjalan (sesuai keputusan v1).

## Lisensi & course

- [ ] Produk software menerbitkan license key saat fulfilled.
- [ ] Key unik, format `TV-XXXX-XXXX-XXXX`, tanpa karakter ambigu.
- [ ] Verifikasi key valid mengembalikan `valid: true` + aktivasi.
- [ ] Key salah/revoked/limit mengembalikan `valid: false` dengan alasan.
- [ ] Instance sama tidak menambah aktivasi.
- [ ] Refund penuh mencabut key.
- [ ] Admin bisa revoke dengan alasan + audit.
- [ ] Course memberi akses lesson setelah beli/langganan.
- [ ] Progress lesson tersimpan untuk user login.
- [ ] Guest yang membeli course bisa menonton lewat order access (tanpa progress).

## Akun & library

- [ ] Register, verifikasi email, login, logout, reset password bekerja.
- [ ] Guest checkout + klaim saat register email sama.
- [ ] Library menampilkan pembelian, langganan, lisensi.
- [ ] Unduh ulang berhasil dan membuat grant baru.
- [ ] Status akses berakhir terlihat setelah refund penuh.
- [ ] Invoice/riwayat order bisa dilihat.
- [ ] Hapus akun menganonimkan identitas + mencabut session.
- [ ] Support tidak bisa melihat password/hash.

## Admin

- [ ] Admin bisa membuat produk, upload file, preview, harga, kategori, publish.
- [ ] Publish gagal jika file/lesson/cover/lisensi kurang.
- [ ] Admin bisa membuat versi baru dan menandai default.
- [ ] Admin bisa membuat/mengubah kupon, koleksi, banner.
- [ ] Admin bisa melihat order, payment, entitlement, email log, audit.
- [ ] Admin bisa refund penuh/sebagian dan process dengan referensi.
- [ ] Admin bisa grant manual dengan alasan wajib.
- [ ] Admin bisa extend/cancel subscription.
- [ ] Admin bisa revoke license.
- [ ] Admin bisa melihat laporan revenue bruto/net, produk terlaris, langganan aktif.
- [ ] Support hanya melihat order/customer + resend/grant; tidak refund/ubah harga.
- [ ] Semua aksi sensitif tercatat di audit log.

## Data & API

- [ ] Semua enum di `10` dipakai konsisten; tidak ada nilai liar.
- [ ] `Order.idempotencyKey`, `Payment.providerOrderId`, `PaymentEvent.providerEventId` unik.
- [ ] `Entitlement` dan `DownloadGrant` punya relasi yang bisa dicabut.
- [ ] Total order = subtotal − diskon; tidak negatif.
- [ ] Order `fulfilled` selalu punya entitlement aktif.
- [ ] Order `refunded` tidak punya grant aktif.
- [ ] Uang integer + currency; tidak ada float.
- [ ] Semua waktu UTC; tanggal lokal Asia/Jakarta.
- [ ] API memakai `{ data }`/`{ error }`; error menyertakan requestId.
- [ ] Pagination bekerja; limit maks 100.
- [ ] Endpoint admin menolak session/role yang salah.
- [ ] Tidak ada endpoint publik yang mengembalikan objectKey/email pembeli lain.

## Security

- [ ] HTTPS + HSTS di production.
- [ ] Secret hanya di env; tidak ada di repo/log/bundle.
- [ ] Bucket R2 tidak public; presigned hanya setelah grant valid.
- [ ] Webhook signature diverifikasi.
- [ ] CSRF/origin check untuk mutasi admin.
- [ ] Rich text disanitasi; `<script>`/`onerror` ditolak.
- [ ] CSP mengizinkan Midtrans/video dan tidak ada error console.
- [ ] Rate limit login/checkout/download/license terbukti.
- [ ] Password Argon2id; cookie HttpOnly/Secure.
- [ ] Refund penuh mencabut akses dalam satu transaksi.
- [ ] Backup terenkripsi; restore diuji.
- [ ] `npm audit` tidak menyisakan high/critical yang belum ditangani.

## Error handling

- [ ] Form gagal validasi mempertahankan isian.
- [ ] Harga berubah menampilkan total baru sebelum bayar.
- [ ] Order expired menampilkan CTA beli ulang, bukan error mentah.
- [ ] Email gagal tidak menghilangkan tombol unduh.
- [ ] Grant expired menampilkan tautan baru/library.
- [ ] 5xx punya requestId dan tercatat.
- [ ] Retry email berhenti setelah 3× dan terlihat di admin.
- [ ] Tidak ada stack trace/objectKey di UI.
- [ ] Setiap kode di `13` punya test/bukti manual.

## Testing & quality gates

- [ ] `npm run lint`, `typecheck`, `test`, `test:e2e`, `build` hijau.
- [ ] Unit test pricing/kupon/entitlement/grace/license.
- [ ] Integration test checkout/webhook/refund/subscription/claim/download.
- [ ] E2E 14 skenario `14` lulus (minimum yang terdampak per fase).
- [ ] Test tidak memakai Midtrans/R2/Resend production.
- [ ] 50 checkout paralel tidak menghasilkan order/entitlement dobel.
- [ ] Coverage service commerce/access/payments ≥ 70%.
- [ ] Tidak ada `console.log` di produksi.

## Deployment

- [ ] Next.js + worker jalan via systemd; restart otomatis.
- [ ] PostgreSQL lokal, migrasi production sukses.
- [ ] Caddy HTTPS + proxy API.
- [ ] R2 + Resend + Midtrans production aktif.
- [ ] Backup harian + restore drill.
- [ ] Monitoring health + alert.
- [ ] Log rotate dan tidak memuat PII/secret.
- [ ] Rollback tag sebelumnya diuji.
- [ ] Satu pembelian production nyata berhasil end-to-end.
- [ ] Langganan production nyata aktif dan memberi akses.
- [ ] Admin/support dilatih.

## Traceability matrix

| MVP item (README) | Flow | Domain/UI | Database | API | Roadmap | Acceptance |
|---|---|---|---|---|---|---|
| Jelajah katalog & pencarian | 03 main | 02 home/listing | Product, ProductPrice | GET products/search | 2 | Katalog |
| Preview produk | 03 main | 02 detail | ProductMedia, ProductFile | GET product | 2 | Katalog, Delivery |
| Keranjang & kupon | 03 main | 02 cart | Cart, Coupon | cart, coupon | 3 | Cart |
| Checkout & bayar | 03 main | 02 checkout | Order, Payment | checkout, Snap | 3 | Checkout, Payments |
| Akses unduhan otomatis | 03 main | 02 success/library | Entitlement, Grant | download | 4 | Delivery |
| Library & unduh ulang | 03 guest | 08 library | Entitlement, Grant | account/library | 5 | Library |
| Klaim akun guest | 03 guest | 08 account | Order.userId | register/claim | 5 | Library |
| Langganan all-access | 03 subscription | 02 All-Access | Plan, Subscription | checkout/subscription | 6 | Langganan |
| Lisensi software | 03 license | 02/08 license | LicenseKey, Activation | licenses/verify | 7 | Lisensi |
| Course & progress | 03 course | 02 detail/lesson | Module, Lesson, Progress | lessons/progress | 7 | Course |
| Admin produk/file | 03 admin | 09 products | Product, Release, File | admin products | 7 | Admin |
| Refund & revoke | 03 refund | 09 refunds | Refund, Entitlement | admin refunds | 7 | Payments, Admin |
| Laporan | — | 09 reports | Payment, Refund | admin reports | 7 | Admin |

Jika ada baris tanpa bukti di kolom mana pun, item tersebut belum selesai.
