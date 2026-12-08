# 10 — Database Schema

## Choice

**PostgreSQL 16 + Prisma.** Order, payment, entitlement, dan langganan saling bergantung dan butuh transaksi serta constraint yang kuat. SQLite cukup untuk demo, tetapi e-commerce dengan refund, langganan, dan laporan lebih aman di PostgreSQL sejak awal. Tidak ada Redis; job disimpan di tabel.

Konvensi:

- Nama tabel `snake_case` lewat `@@map`; model Prisma `PascalCase`.
- ID `cuid2` string.
- Uang integer **minor unit** + `currency` (`IDR` exponent 0). Tidak ada float.
- Waktu UTC; tampilan `Asia/Jakarta`.
- Soft delete hanya untuk `Product` (status `archived`), bukan hard delete.
- Semua tabel `createdAt`; yang bisa berubah `updatedAt`.
- Email disimpan lowercase; password Argon2id.

## Entity relationship (ringkas)

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o{ ORDER : places
    USER ||--o{ SUBSCRIPTION : owns
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION : sold_as
    SUBSCRIPTION ||--o{ ORDER : billed_by
    PRODUCT ||--o{ PRODUCT_PRICE : priced
    PRODUCT ||--o{ PRODUCT_RELEASE : releases
    PRODUCT_RELEASE ||--o{ PRODUCT_FILE : contains
    PRODUCT ||--o{ PRODUCT_MEDIA : media
    PRODUCT ||--o{ ENTITLEMENT : grants
    ORDER ||--o{ ORDER_ITEM : contains
    ORDER ||--o{ PAYMENT : paid_by
    PAYMENT ||--o{ REFUND : refunds
    ORDER_ITEM ||--o{ ENTITLEMENT : creates
    ENTITLEMENT ||--o{ DOWNLOAD_GRANT : allows
    DOWNLOAD_GRANT ||--o{ DOWNLOAD_EVENT : logs
    ENTITLEMENT ||--o{ LICENSE_KEY : issues
    PRODUCT ||--o{ LESSON : course
    CART ||--o{ CART_ITEM : holds
    COUPON ||--o{ COUPON_REDEMPTION : used
```

## Models

### User

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| email | String @unique | lowercase |
| name | String | |
| passwordHash | String? | null untuk guest/claim |
| role | UserRole | `admin`, `support`, `customer` |
| emailVerifiedAt | DateTime? | |
| isActive | Boolean @default(true) | |
| lastLoginAt | DateTime? | |
| createdAt / updatedAt | DateTime | |

Index: `role`, `emailVerifiedAt`.

**Catatan:** pelanggan adalah `User` dengan role `customer`; tidak ada tabel `Customer` terpisah. Istilah "customer" di dokumen lain merujuk ke model ini.

### Session

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| userId | String | FK User |
| tokenHash | String @unique | SHA-256 |
| csrfToken | String | untuk form cookie |
| expiresAt | DateTime | |
| ip / userAgent | String? | |
| lastUsedAt | DateTime | |

Index: `userId`, `expiresAt`.

### EmailVerificationToken / PasswordResetToken

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| userId | String | FK |
| tokenHash | String @unique | |
| expiresAt | DateTime | |
| usedAt | DateTime? | |
| createdAt | DateTime | |

### Product

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| slug | String @unique | |
| previousSlug | String? | redirect 301 |
| title | String | |
| kind | ProductKind | |
| status | ProductStatus | `draft`, `published`, `archived` |
| shortDescription | String | ≤ 180 |
| description | String | sanitized HTML/markdown |
| categoryId | String | FK ProductCategory |
| coverUrl | String | https |
| includedInSubscription | Boolean @default(true) | |
| licenseRequired | Boolean @default(false) | software |
| downloadLimit | Int @default(5) | |
| maxActivations | Int @default(3) | |
| version | String @default("1.0.0") | rilis terbaru |
| salesCount | Int @default(0) | denormalisasi |
| featured | Boolean @default(false) | |
| publishedAt | DateTime? | |
| seoTitle / seoDescription | String? | |
| ogImageUrl | String? | |
| createdAt / updatedAt | DateTime | |

Index: `status`, `kind`, `categoryId`, `featured`, `publishedAt`.
Search index: `GIN` pada `to_tsvector` atau `pg_trgm` untuk title/description (migration manual).

### ProductPrice

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| productId | String | FK |
| currency | String | `IDR` |
| amount | Int | minor unit |
| compareAtAmount | Int? | > amount |
| isActive | Boolean @default(true) | |

Unique: `(productId, currency)`.

### ProductCategory

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| slug | String @unique | |
| name | String | |
| description | String? | |
| icon | String? | nama ikon |
| sortOrder | Int | |
| isActive | Boolean @default(true) | |

### Tag / ProductTag

`Tag`: id, slug unique, name.
`ProductTag`: productId + tagId, unique bersama.

### ProductMedia

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| productId | String | FK |
| type | MediaType | `image`, `video` |
| url | String | https / YouTube |
| alt | String? | |
| sortOrder | Int | |
| isPreview | Boolean @default(false) | boleh diakses publik |

### ProductRelease

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| productId | String | FK |
| version | String | semver |
| notes | String? | changelog |
| isDefault | Boolean @default(false) | |
| status | String @default("active") | `active|broken` |
| createdAt | DateTime | |

Unique: `(productId, version)`.

### ProductFile

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| productId | String | FK |
| releaseId | String | FK ProductRelease |
| label | String | |
| objectKey | String | R2 key, jangan pernah dikirim ke klien |
| sizeBytes | BigInt | |
| contentType | String | |
| checksumSha256 | String? | |
| isPreview | Boolean @default(false) | file preview publik |
| sortOrder | Int | |
| createdAt | DateTime | |

### ProductFaq

id, productId, question, answer, sortOrder.

### BundleItem

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| bundleId | String | FK Product (kind bundle) |
| includedProductId | String | FK Product |
| sortOrder | Int | |

Unique: `(bundleId, includedProductId)`.

### CourseModule / Lesson / LessonProgress

**CourseModule:** id, productId, title, sortOrder.
**Lesson:** id, moduleId, slug, title, videoUrl?, content?, durationSeconds?, isPreview, sortOrder, attachmentFileId?.
**LessonProgress:** id, userId, lessonId, completedAt; unique `(userId, lessonId)`.

### Collection / CollectionProduct

**Collection:** id, slug unique, title, description, coverUrl, sortOrder, isActive.
**CollectionProduct:** collectionId, productId, sortOrder; unique bersama.

### Banner

id, eyebrow, title, subtitle, ctaLabel, ctaUrl, imageUrl, backgroundColor, sortOrder, isActive.

### Cart / CartItem

**Cart:** id, userId?, sessionId?, currency, expiresAt, createdAt, updatedAt.
**CartItem:** id, cartId, productId, priceSnapshot, addedAt; unique `(cartId, productId)`.

Satu cart per user dan per session; saat login digabung.

### Order

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| orderNumber | String @unique | `TV-YYMMDD-XXXX` |
| userId | String? | null guest |
| email | String | |
| name | String | |
| phone | String? | |
| kind | OrderKind | `product`, `subscription` |
| status | OrderStatus | lihat enum |
| currency | String | IDR |
| subtotal | Int | |
| discountTotal | Int @default(0) | |
| total | Int | |
| couponId | String? | |
| subscriptionId | String? | FK Subscription |
| idempotencyKey | String @unique | |
| expiresAt | DateTime | |
| paidAt / fulfilledAt / cancelledAt | DateTime? | |
| notes | String? | |
| source | String @default("web") | `web|manual` |
| createdAt / updatedAt | DateTime | |

Index: `status`, `email`, `createdAt`, `userId`.

### OrderItem

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| orderId | String | FK |
| itemType | String | `product`, `plan` |
| productId | String? | null untuk plan |
| planId | String? | null untuk produk |
| titleSnapshot | String | |
| productKind | ProductKind? | null untuk plan |
| price | Int | |
| discount | Int @default(0) | |
| quantity | Int @default(1) | selalu 1 |
| licenseRequired | Boolean @default(false) | |
| downloadLimit | Int? | |
| includedInSubscriptionSnapshot | Boolean @default(true) | |

Constraint aplikasi: tepat salah satu dari `productId`/`planId` terisi sesuai `itemType`.

### Payment

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| orderId | String | FK |
| provider | String | `midtrans` |
| providerOrderId | String @unique | `TV-<orderNumber>-<attempt>` |
| providerTransactionId | String? | |
| attempt | Int @default(1) | |
| amount | Int | |
| status | PaymentStatus | |
| method | String? | |
| snapToken / snapRedirectUrl | String? | |
| isOrphan / isDuplicate / needsReview | Boolean @default(false) | |
| paidAt / expiresAt | DateTime? | |
| rawPayload | Json? | admin only |
| createdAt / updatedAt | DateTime | |

### PaymentEvent

id, paymentId?, providerOrderId, providerEventId unique, eventType, payload Json, processedAt, createdAt.

### Refund

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| orderId | String | FK |
| paymentId | String | FK |
| amount | Int | > 0 |
| reason | String | |
| status | RefundStatus | |
| requestedBy | String | `customer|admin|system` |
| approvedByUserId / processedByUserId | String? | |
| providerRefundId | String? | referensi transfer |
| notes | String? | |
| decidedAt / processedAt | DateTime? | |
| createdAt / updatedAt | DateTime | |

### Coupon / CouponRedemption

**Coupon:** id, code unique, type `percent|fixed`, value, minSubtotal?, maxUses?, usedCount, startsAt, endsAt, scope `all|product|category`, productId?, categoryId?, isActive, createdAt.
**CouponRedemption:** id, couponId, orderId unique, userId?, email, createdAt.

### SubscriptionPlan

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| slug | String @unique | `all-access-monthly`, `all-access-yearly` |
| name | String | |
| interval | String | `monthly`, `yearly` |
| price | Int | |
| currency | String | IDR |
| benefits | Json | daftar benefit |
| isActive | Boolean @default(true) | |

### Subscription

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| userId | String | FK |
| planId | String | FK |
| status | SubscriptionStatus | `active`, `expired`, `cancelled` |
| currentPeriodStart | DateTime | |
| currentPeriodEnd | DateTime | |
| cancelAtPeriodEnd | Boolean @default(false) | |
| cancelledAt | DateTime? | |
| startedAt | DateTime | |
| createdAt / updatedAt | DateTime | |

Index: `userId`, `status`, `currentPeriodEnd`.

### Entitlement

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| userId | String? | null guest |
| email | String | |
| productId | String | FK |
| sourceType | EntitlementSource | `purchase`, `bundle`, `manual`, `subscription` |
| orderItemId | String? | |
| subscriptionId | String? | |
| grantedAt | DateTime | |
| expiresAt | DateTime? | null permanen |
| revokedAt | DateTime? | |
| revokeReason | String? | |
| createdAt | DateTime | |

Unique: `(orderItemId, productId)` untuk purchase; `(userId, productId, sourceType, subscriptionId)` untuk subscription (jika dipakai).
Index: `userId`, `email`, `productId`, `revokedAt`.

### DownloadGrant

| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| entitlementId | String | FK |
| tokenHash | String @unique | SHA-256 token |
| expiresAt | DateTime | |
| maxDownloads | Int | |
| downloadsUsed | Int @default(0) | |
| lastDownloadAt | DateTime? | |
| revokedAt | DateTime? | |
| context | String | `email|library|manual` |
| createdAt | DateTime | |

### DownloadEvent

id, grantId, productFileId?, ip, userAgent, createdAt.

### LicenseKey / LicenseActivation

**LicenseKey:** id, productId, entitlementId, key unique, status `active|revoked|expired`, maxActivations, activationsUsed, lastVerifiedAt?, revokedAt?, createdAt.
**LicenseActivation:** id, licenseId, instanceId, ip, activatedAt; unique `(licenseId, instanceId)`.

### Setting

id, key unique, value Json, updatedAt, updatedByUserId?.

Setting yang dipakai: nama toko, tagline, support email, base URL, downloadLimit, grantTtlHours, orderExpiryMinutes, graceDays, licenseText, newsletterEnabled.

### NewsletterSubscriber

id, email unique, status `subscribed|unsubscribed`, source, createdAt, unsubscribedAt?.

### SupportMessage

id, name, email, orderNumber?, message, status `open|replied|closed`, createdAt, repliedAt?.

### EmailLog

id, orderId?, userId?, toEmail, template, status `queued|sent|failed`, error?, sentAt?, createdAt.

### Job

id, type, payload Json, status `queued|running|done|failed`, attempts, nextRunAt, lastError?, lockedAt?, createdAt, updatedAt.

Index: `(status, nextRunAt)`.

### AuditLog

id, actorUserId?, action, entityType, entityId, before Json?, after Json?, ip?, userAgent?, createdAt.

Index: `(entityType, entityId)`, `createdAt`.

## Enums

```prisma
enum UserRole { admin support customer }
enum ProductKind { template preset ebook course software bundle }
enum ProductStatus { draft published archived }
enum MediaType { image video }
enum OrderKind { product subscription }
enum OrderStatus { pending_payment fulfilled cancelled expired refunded partially_refunded }
enum PaymentStatus { pending paid failed expired refunded partially_refunded }
enum RefundStatus { requested approved rejected processed }
enum SubscriptionStatus { active expired cancelled }
enum EntitlementSource { purchase bundle manual subscription }
enum LicenseStatus { active revoked expired }
enum CouponType { percent fixed }
```

Enum ini identik di API, UI, dan acceptance criteria. Perubahan harus memperbarui `03`–`07`, `11`, dan `17`.

## Data rules

1. **Uang:** integer minor unit; IDR tanpa desimal. Format hanya di UI.
2. **Transaksi:** checkout, fulfillment, refund, subscription activation, dan revoke memakai `prisma.$transaction` dengan isolation `Serializable` (atau `RepeatableRead` + retry) dan retry deadlock maks 3×.
3. **Idempotensi:** `Order.idempotencyKey`, `Payment.providerOrderId`, `PaymentEvent.providerEventId`, `CouponRedemption.orderId`, `EmailLog` tidak unik (boleh kirim ulang).
4. **Hapus:** order/payment/refund/audit tidak dihapus. Produk diarsipkan. User dianonimkan, bukan dihapus.
5. **File:** `objectKey` tidak pernah masuk response publik. Hanya server yang membuat presigned URL.
6. **PII:** email/nama/IP adalah data pribadi; jangan dikirim ke layanan eksternal selain email provider dan payment provider.
7. **Retensi:** `DownloadEvent` IP 90 hari; audit 1 tahun; email log 1 tahun; job selesai 30 hari.
8. **Backup:** `pg_dump` harian + WAL archiving bila memungkinkan; restore drill wajib.
9. **Search:** index trigram pada `product.title`, `product.short_description`; query minimal 2 karakter.
10. **Denormalisasi:** `salesCount` dihitung ulang job harian dari order fulfilled; jangan percaya increment saja.

## Seed

- 1 admin dari env `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`.
- 6 kategori: Template, Preset, Ebook, Course, Software, Bundle.
- 2 plan langganan (bulanan Rp99.000, tahunan Rp899.000) — **ilustrasi**.
- 1 banner hero, 1 koleksi "Starter Pack".
- 3 produk contoh di development (template, preset, software) dengan file dummy kecil; tidak ada di production.
- Setting default.
