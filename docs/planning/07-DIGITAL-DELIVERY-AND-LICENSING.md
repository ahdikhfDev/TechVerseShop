# 07 — Digital Delivery & Licensing

## Goal

Memberi file yang tepat kepada orang yang tepat, tanpa URL publik permanen, dan mencabut akses saat refund. Untuk software, memberi license key yang bisa diverifikasi aplikasi pelanggan.

## Storage

| Item | Nilai |
|---|---|
| Provider | Cloudflare R2 (S3-compatible) |
| Bucket | private, tanpa public access |
| Path | `products/<productId>/<releaseVersion>/<fileId>-<slug>.<ext>` |
| Upload | presigned PUT dari server, maksimal 500MB per file |
| Download | presigned GET 5 menit, dibuat setelah grant valid |
| Checksum | SHA-256 disimpan saat commit upload |
| Backup | metadata di DB; file mengandalkan replikasi R2; **verify** lifecycle/backup di provider |

Aturan:

- Tidak ada object ACL public. Jangan pernah menyimpan URL R2 permanen di database atau email.
- File preview/edit (gambar, video pendek) boleh di bucket publik terpisah atau CDN; file produk utama selalu private.
- Nama file unduhan disanitasi; jangan memakai path user input mentah.
- Content-Type di-set saat presign; validasi ekstensi + MIME di server setelah upload (head object).
- File yatim (upload tanpa commit) dibersihkan job harian setelah 24 jam.

## Entities

- `ProductFile`: produk, rilis, label, objectKey, sizeBytes, contentType, checksum, isPreview, sortOrder.
- `ProductRelease`: produk, versi (`1.0.0`), catatan, createdAt; semua file utama milik satu rilis.
- `Entitlement`: sumber akses (`purchase`, `subscription`, `bundle`, `manual`), user/email, produk, orderItem/subscription, grantedAt, expiresAt?, revokedAt?.
- `DownloadGrant`: entitlement, tokenHash, expiresAt, maxDownloads, downloadsUsed, lastDownloadAt, revokedAt.
- `DownloadEvent`: grant, file, IP, user agent, createdAt.
- `LicenseKey`: produk software, entitlement, key, status, maxActivations, activationsUsed, revokedAt.
- `LicenseActivation`: license, instanceId, ip, activatedAt.

## Entitlement rules

```text
hasAccess(user/email, product):
  entitlement aktif (revokedAt null, expiresAt null atau belum lewat)
  OR subscription berstatus `active`/`cancelled` AND now <= periodEnd + grace AND product.includedInSubscription
  OR produk lesson preview (course)
```

- Entitlement dibuat saat order `fulfilled`, satu per order item; bundle membuat entitlement untuk tiap produk included.
- Entitlement tidak kadaluwarsa untuk pembelian satuan.
- Refund penuh mencabut entitlement; refund sebagian tidak.
- Entitlement manual hanya lewat admin + audit.
- Langganan **tidak** membuat entitlement per produk; akses dihitung saat request agar produk baru otomatis termasuk (jika `includedInSubscription`).

## Download flow

1. **Dari email:** email berisi `https://domain/download/<token>`; token adalah grant 72 jam, maksimal 5 unduhan.
2. **Dari library:** user login → klik unduh → server membuat grant baru 10 menit, 1 unduhan, lalu mengembalikan URL `/download/<token>`.
3. Route `/download/<token>`:
   - hash token, cari grant;
   - cek `revokedAt`, `expiresAt`, `downloadsUsed < maxDownloads`;
   - cek entitlement masih aktif (atau subscription aktif);
   - pilih file versi terbaru (default) atau file tertentu jika `?file=<id>`;
   - increment `downloadsUsed` + catat `DownloadEvent` dalam transaksi;
   - buat presigned GET R2 5 menit;
   - `302` ke signed URL.
4. Jika grant habis/kedaluwarsa: halaman "Tautan kedaluwarsa" + CTA login/library atau minta tautan baru via email.
5. Rate limit: 10 download request / 10 menit per user/IP; 30 / jam per grant.
6. Jangan menampilkan objectKey, bucket, atau signed URL di halaman; hanya redirect.

**Kenapa token grant, bukan langsung signed URL di email:** signed URL R2 berumur pendek dan tidak bisa dicabut; grant bisa dicabut saat refund, dibatasi jumlah, dan diaudit.

## Download limits

| Konteks | TTL | Max unduhan |
|---|---|---|
| Email (pembelian) | 72 jam | `Product.downloadLimit` default 5 |
| Library (pembelian) | 10 menit | 1 per klik |
| Library (langganan) | 10 menit | 1 per klik |
| Support/manual | 24 jam | 3 |

- Admin dapat mengubah limit default di setting; perubahan berlaku untuk grant baru.
- Pelanggan dapat meminta tautan baru dari library kapan saja selama entitlement aktif.
- Jangan memblokir unduhan ulang secara permanen; batas hanya anti-sharing, bukan anti-pelanggan.

## Versions and updates

- Setiap upload file utama membuat `ProductRelease` baru (versi `major.minor.patch`).
- Pembeli selalu mendapat rilis terbaru saat mengunduh, kecuali memilih file versi lama dari library (opsional fase 2).
- Grant tidak terikat ke rilis; jika file rilis terbaru hilang/rusak, admin dapat menandai rilis `broken` dan mengembalikan default ke rilis sebelumnya.
- Update tidak mengubah harga atau entitlement.
- Email "update tersedia" hanya dikirim jika admin menyalakan opsi; default mati untuk menghindari spam.

## License keys

- Dibuat saat fulfillment untuk produk `licenseRequired = true`.
- Format `TV-XXXX-XXXX-XXXX`; alfabet tanpa `0O1I`; unik; disimpan sebagai teks (bukan hash) karena harus ditampilkan ke pemilik.
- `maxActivations` default 3, dapat diubah per produk.
- Key terkait entitlement; refund penuh/chargeback → `revoked`.

**Verification API** `POST /api/licenses/verify`:

```json
{ "productSlug": "plugin-seo", "key": "TV-9K2M-7Q4X-AB3C", "instanceId": "site-abc-123" }
```

```json
{ "data": { "valid": true, "status": "active", "activationsUsed": 1, "maxActivations": 3, "expiresAt": null } }
```

- Key salah → `valid: false`, `reason: "invalid"` (jangan bedakan produk/key).
- Key revoked → `reason: "revoked"`.
- Key valid tetapi aktivasi penuh dan instance baru → `reason: "activation_limit"`.
- Aktivasi dengan `instanceId` sama tidak menambah counter.
- Rate limit 30/menit per IP; 10/menit per key.
- API publik tanpa auth; keamanan dari entropy key + rate limit. Jangan mengembalikan email/nama pembeli.

## Course delivery

- Lesson `isPreview` dapat diakses tanpa entitlement.
- Lesson terkunci hanya mengirim metadata (judul, durasi) ke publik; URL video dan konten hanya untuk yang berhak.
- Video memakai URL embed eksternal (YouTube unlisted/Vimeo); jangan menyimpan URL di HTML publik untuk lesson terkunci.
- Lampiran lesson memakai grant/file yang sama seperti produk.
- `LessonProgress` menyimpan `userId`, `lessonId`, `completedAt`; progress course = lesson selesai / total lesson non-preview.
- Guest yang membeli course dapat menonton lewat order access, tetapi progress hanya untuk akun; UI menawarkan klaim akun.

## Anti-piracy and abuse

Yang **dilakukan**:

- Bucket private + signed URL + token acak.
- Batas unduhan + audit IP/UA.
- Revoke saat refund/chargeback.
- License key untuk software.
- Watermark PDF per pembeli hanya fase 2 (butuh processing queue).
- Monitoring: satu grant dipakai dari > 10 IP berbeda dalam 24 jam → tandai `suspicious` untuk admin.

Yang **tidak dilakukan** di MVP:

- DRM, enkripsi file, aplikasi desktop, atau pembatasan keras per perangkat.
- Menarik file yang sudah diunduh (tidak mungkin secara teknis).
- Deteksi pembajakan otomatis di internet.

## GDPR/privacy

- File yang diunggah tidak boleh memuat data pribadi pelanggan lain.
- Log unduhan menyimpan IP; retensi 90 hari, lalu agregasi.
- Permintaan hapus akun: anonimisasi identitas, pertahankan order/refund untuk pembukuan; file yang sudah diunduh tidak bisa ditarik.

## Failure handling

| Kejadian | Perilaku |
|---|---|
| R2 down | Grant valid, unduhan gagal 503; UI minta coba lagi |
| File tidak ditemukan | 404 + log; admin re-upload versi |
| Grant kedaluwarsa | Halaman minta tautan baru; library bisa membuat grant baru |
| Entitlement dicabut | 403 "Akses produk ini sudah tidak aktif" |
| Checksum beda | Tandai file rusak, blokir unduhan, alert admin |
| License API down | Aplikasi pelanggan menangani offline grace (bukan tanggung jawab toko) |
| Email link dipakai orang lain | Batas unduhan + IP log; admin bisa revoke grant |

## Acceptance

- [ ] File produk tidak bisa diakses tanpa grant; bucket menolak akses publik.
- [ ] Grant email kedaluwarsa 72 jam dan berhenti setelah 5 unduhan.
- [ ] Library membuat grant baru dan berhasil mengunduh.
- [ ] Refund penuh mencabut grant + entitlement + license.
- [ ] Refund sebagian tidak mencabut akses.
- [ ] License key valid/revoked/limit menghasilkan respons berbeda.
- [ ] Lesson terkunci tidak membocorkan URL video.
- [ ] Semua unduhan tercatat di `DownloadEvent`.
