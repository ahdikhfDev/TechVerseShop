export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "INVALID_CREDENTIALS",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "PRODUCT_NOT_AVAILABLE",
  "CART_EMPTY",
  "PRICE_CHANGED",
  "COUPON_INVALID",
  "COUPON_EXHAUSTED",
  "IDEMPOTENCY_CONFLICT",
  "ORDER_EXPIRED",
  "ORDER_ALREADY_FULFILLED",
  "PAYMENT_NOT_FOUND",
  "PAYMENT_AMOUNT_MISMATCH",
  "PAYMENT_PROVIDER_UNAVAILABLE",
  "PAYMENT_ALREADY_PROCESSED",
  "DOWNLOAD_EXPIRED",
  "DOWNLOAD_LIMIT_REACHED",
  "DOWNLOAD_REVOKED",
  "ENTITLEMENT_REVOKED",
  "LICENSE_INVALID",
  "LICENSE_REVOKED",
  "LICENSE_ACTIVATION_LIMIT",
  "SUBSCRIPTION_REQUIRED",
  "SUBSCRIPTION_EXPIRED",
  "REFUND_EXCEEDS_PAYMENT",
  "REFUND_NOT_ALLOWED",
  "FILE_UPLOAD_INVALID",
  "STORAGE_UNAVAILABLE",
  "EMAIL_DELIVERY_FAILED",
  "RATE_LIMITED",
  "DATABASE_BUSY",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "Periksa kembali data yang kamu isi.",
  INVALID_CREDENTIALS: "Email atau password salah.",
  UNAUTHORIZED: "Kamu perlu masuk terlebih dahulu.",
  FORBIDDEN: "Kamu tidak punya akses.",
  NOT_FOUND: "Data tidak ditemukan.",
  PRODUCT_NOT_AVAILABLE: "Produk ini tidak tersedia untuk dibeli.",
  CART_EMPTY: "Keranjang kamu masih kosong.",
  PRICE_CHANGED: "Harga produk baru saja berubah. Cek total terbaru sebelum bayar.",
  COUPON_INVALID: "Kupon ini tidak berlaku.",
  COUPON_EXHAUSTED: "Kupon ini sudah mencapai batas pemakaian.",
  IDEMPOTENCY_CONFLICT: "Permintaan checkout sebelumnya berbeda. Buat checkout baru.",
  ORDER_EXPIRED: "Waktu pembayaran habis. Produk belum dibeli.",
  ORDER_ALREADY_FULFILLED: "Pesanan ini sudah diproses.",
  PAYMENT_NOT_FOUND: "Pembayaran tidak ditemukan.",
  PAYMENT_AMOUNT_MISMATCH: "Nominal pembayaran tidak cocok.",
  PAYMENT_PROVIDER_UNAVAILABLE: "Pembayaran online sedang gangguan. Coba lagi atau hubungi support.",
  PAYMENT_ALREADY_PROCESSED: "Pembayaran ini sudah diproses.",
  DOWNLOAD_EXPIRED: "Tautan unduhan sudah kedaluwarsa. Buka library untuk membuat tautan baru.",
  DOWNLOAD_LIMIT_REACHED: "Batas unduhan tautan ini sudah habis. Buat tautan baru dari library.",
  DOWNLOAD_REVOKED: "Akses unduhan ini sudah dicabut.",
  ENTITLEMENT_REVOKED: "Akses produk ini sudah berakhir.",
  LICENSE_INVALID: "Lisensi tidak valid.",
  LICENSE_REVOKED: "Lisensi sudah dicabut.",
  LICENSE_ACTIVATION_LIMIT: "Batas aktivasi lisensi sudah tercapai.",
  SUBSCRIPTION_REQUIRED: "Konten ini khusus pelanggan All-Access.",
  SUBSCRIPTION_EXPIRED: "Langganan kamu sudah berakhir.",
  REFUND_EXCEEDS_PAYMENT: "Total refund melebihi nominal pembayaran.",
  REFUND_NOT_ALLOWED: "Refund tidak dapat diproses untuk status ini.",
  FILE_UPLOAD_INVALID: "File tidak valid atau terlalu besar.",
  STORAGE_UNAVAILABLE: "Penyimpanan file sedang gangguan.",
  EMAIL_DELIVERY_FAILED: "Email gagal dikirim.",
  RATE_LIMITED: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  DATABASE_BUSY: "Server sedang sibuk. Coba lagi.",
  INTERNAL_ERROR: "Terjadi kesalahan di server. Coba lagi sebentar.",
};

function defaultStatus(code: ErrorCode): number {
  switch (code) {
    case "VALIDATION_ERROR":
    case "COUPON_INVALID":
    case "FILE_UPLOAD_INVALID":
      return 422;
    case "INVALID_CREDENTIALS":
    case "UNAUTHORIZED":
      return 401;
    case "FORBIDDEN":
    case "DOWNLOAD_REVOKED":
    case "ENTITLEMENT_REVOKED":
    case "SUBSCRIPTION_REQUIRED":
    case "SUBSCRIPTION_EXPIRED":
      return 403;
    case "NOT_FOUND":
    case "PAYMENT_NOT_FOUND":
      return 404;
    case "DOWNLOAD_EXPIRED":
    case "DOWNLOAD_LIMIT_REACHED":
      return 410;
    case "RATE_LIMITED":
      return 429;
    case "STORAGE_UNAVAILABLE":
    case "PAYMENT_PROVIDER_UNAVAILABLE":
    case "EMAIL_DELIVERY_FAILED":
    case "DATABASE_BUSY":
      return 503;
    case "INTERNAL_ERROR":
      return 500;
    case "ORDER_ALREADY_FULFILLED":
    case "PAYMENT_ALREADY_PROCESSED":
    case "LICENSE_INVALID":
    case "LICENSE_REVOKED":
    case "LICENSE_ACTIVATION_LIMIT":
      return 200;
    default:
      return 409;
  }
}

export class AppError extends Error {
  code: ErrorCode;
  status: number;
  details?: Array<{ field: string; message: string }>;

  constructor(
    code: ErrorCode,
    options: {
      message?: string;
      status?: number;
      details?: Array<{ field: string; message: string }>;
    } = {},
  ) {
    super(options.message ?? ERROR_MESSAGES[code]);
    this.name = "AppError";
    this.code = code;
    this.status = options.status ?? defaultStatus(code);
    this.details = options.details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
