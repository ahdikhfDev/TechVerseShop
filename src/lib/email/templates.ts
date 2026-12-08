import { env } from "../env";
import { formatIDR } from "../money";

export interface EmailLineItem {
  title: string;
  price: number;
}

export interface DownloadLink {
  label: string;
  url: string;
  expiresAt: string;
  downloadsLeft?: number;
}

export interface EmailData {
  name?: string;
  orderNumber?: string;
  items?: EmailLineItem[];
  subtotal?: number;
  discount?: number;
  total?: number;
  orderUrl?: string;
  invoiceUrl?: string;
  downloads?: DownloadLink[];
  licenses?: Array<{ product: string; key: string }>;
  planName?: string;
  periodEnd?: string;
  libraryUrl?: string;
  reason?: string;
  verifyUrl?: string;
  resetUrl?: string;
  code?: string;
  expiresMinutes?: number;
  supportEmail?: string;
}

const COLORS = {
  red: "#C60108",
  ink: "#101010",
  muted: "#6B6B70",
  line: "#E2E2E6",
  bg: "#F4F4F6",
};

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function layout(title: string, preheader: string, body: string): string {
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:${COLORS.bg};font-family:Inter,Arial,sans-serif;color:${COLORS.ink}">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg};padding:32px 16px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:${COLORS.ink};padding:20px 28px">
  <span style="display:inline-block;background:${COLORS.red};color:#fff;border-radius:8px;padding:6px 9px;font-weight:700;font-size:13px">TechVerse</span>
  <span style="color:#fff;font-weight:700;font-size:18px;margin-left:10px;letter-spacing:-.02em">Discover. Shop. Upgrade.</span>
</td></tr>
<tr><td style="padding:32px 28px">
${body}
</td></tr>
<tr><td style="padding:18px 28px;background:${COLORS.bg};color:${COLORS.muted};font-size:12px;line-height:20px">
  Butuh bantuan? Balas email ini atau hubungi ${escapeHtml(env.EMAIL_FROM)}.
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function button(label: string, url: string, outline = false): string {
  const style = outline
    ? `background:#fff;color:${COLORS.red};border:2px solid ${COLORS.red}`
    : `background:${COLORS.red};color:#fff;border:2px solid ${COLORS.red}`;
  return `<a href="${escapeHtml(url)}" style="display:inline-block;${style};text-decoration:none;border-radius:999px;padding:12px 22px;font-weight:700;font-size:14px;margin:8px 8px 8px 0">${escapeHtml(label)}</a>`;
}

export function renderEmail(template: string, data: EmailData): { subject: string; html: string } {
  const name = data.name ? escapeHtml(data.name) : "Sahabat TechVerse";
  const downloadList = (data.downloads ?? [])
    .map(
      (item) => `<tr><td style="padding:10px 0;border-bottom:1px solid ${COLORS.line}">
        <div style="font-weight:600;font-size:14px">${escapeHtml(item.label)}</div>
        <div style="font-size:11px;color:${COLORS.muted};margin:3px 0 8px">Tautan berlaku sampai ${escapeHtml(item.expiresAt)}${item.downloadsLeft ? ` · ${item.downloadsLeft} unduhan` : ""}</div>
        ${button("Unduh", item.url)}
      </td></tr>`,
    )
    .join("");

  switch (template) {
    case "order_receipt": {
      const items = (data.items ?? [])
        .map(
          (item) =>
            `<tr><td style="padding:8px 0;border-bottom:1px solid ${COLORS.line};font-size:13px">${escapeHtml(item.title)}</td><td style="padding:8px 0;border-bottom:1px solid ${COLORS.line};text-align:right;font-size:13px;font-weight:600">${formatIDR(item.price)}</td></tr>`,
        )
        .join("");
      const html = layout(
        "Pesanan kamu sudah aktif",
        "Akses produk sudah tersedia.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Halo ${name}, pesananmu sudah aktif.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Terima kasih sudah membeli di TechVerse. Semua produk digital bisa langsung diakses.</p>
        <p style="font-size:12px;color:${COLORS.muted}">Nomor pesanan</p>
        <p style="font-size:20px;font-weight:700;margin:2px 0 18px">${escapeHtml(data.orderNumber ?? "")}</p>
        <table width="100%" cellpadding="0" cellspacing="0">${items}
          ${data.discount ? `<tr><td style="padding:8px 0;font-size:13px;color:${COLORS.muted}">Diskon</td><td style="padding:8px 0;text-align:right;font-size:13px;color:${COLORS.muted}">-${formatIDR(data.discount)}</td></tr>` : ""}
          <tr><td style="padding:12px 0;font-size:14px;font-weight:700">Total</td><td style="padding:12px 0;text-align:right;font-size:18px;font-weight:700">${formatIDR(data.total ?? 0)}</td></tr>
        </table>
        <div style="margin-top:20px">${button("Buka pesanan", data.orderUrl ?? env.APP_BASE_URL)}${button("Lihat invoice", data.invoiceUrl ?? "#", true)}</div>
        <p style="font-size:12px;color:${COLORS.muted};line-height:20px">Produk digital tidak memerlukan pengiriman. Simpan email ini sebagai bukti pembelian.</p>`,
      );
      return { subject: `Pesanan ${data.orderNumber} sudah aktif · TechVerse`, html };
    }
    case "download_ready": {
      const html = layout(
        "Produk kamu siap diunduh",
        "Tautan unduhan ada di dalam.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Asetmu siap diunduh.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, ini tautan unduhan untuk pesanan <strong>${escapeHtml(data.orderNumber ?? "")}</strong>.</p>
        <table width="100%" cellpadding="0" cellspacing="0">${downloadList}</table>
        ${data.licenses?.length ? `<div style="margin-top:18px;padding:14px;background:${COLORS.bg};border-radius:10px"><p style="margin:0 0 4px;font-size:12px;color:${COLORS.muted}">Lisensi software</p>${data.licenses.map((license) => `<p style="margin:4px 0;font-family:monospace;font-size:13px">${escapeHtml(license.product)}: <strong>${escapeHtml(license.key)}</strong></p>`).join("")}</div>` : ""}
        <div style="margin-top:18px">${button("Buka library", data.libraryUrl ?? `${env.APP_BASE_URL}/library`)}</div>
        <p style="font-size:12px;color:${COLORS.muted}">Tautan unduhan punya batas waktu dan jumlah unduhan. Kamu selalu bisa membuat tautan baru dari library.</p>`,
      );
      return { subject: `Unduhan pesanan ${data.orderNumber} · TechVerse`, html };
    }
    case "verify_email": {
      const html = layout(
        "Verifikasi email",
        "Satu klik untuk mengaktifkan akun.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Verifikasi email kamu.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, klik tombol di bawah untuk mengaktifkan akun TechVerse. Tautan berlaku ${data.expiresMinutes ?? 1440} menit.</p>
        <div style="margin-top:18px">${button("Verifikasi email", data.verifyUrl ?? "#")}</div>
        <p style="font-size:12px;color:${COLORS.muted}">Kalau kamu tidak mendaftar, abaikan email ini.</p>`,
      );
      return { subject: "Verifikasi email TechVerse", html };
    }
    case "reset_password": {
      const html = layout(
        "Reset password",
        "Tautan reset password.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Reset password.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, kamu meminta reset password. Tautan ini berlaku ${data.expiresMinutes ?? 60} menit dan hanya bisa dipakai sekali.</p>
        <div style="margin-top:18px">${button("Buat password baru", data.resetUrl ?? "#")}</div>
        <p style="font-size:12px;color:${COLORS.muted}">Jika kamu tidak meminta reset, abaikan email ini.</p>`,
      );
      return { subject: "Reset password TechVerse", html };
    }
    case "subscription_active": {
      const html = layout(
        "All-Access aktif",
        "Akses katalog terbuka.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">All-Access kamu aktif.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, paket <strong>${escapeHtml(data.planName ?? "All-Access")}</strong> aktif sampai ${escapeHtml(data.periodEnd ?? "-")}.</p>
        <div style="margin-top:18px">${button("Jelajahi library", data.libraryUrl ?? `${env.APP_BASE_URL}/library`)}</div>`,
      );
      return { subject: "All-Access TechVerse aktif", html };
    }
    case "subscription_reminder": {
      const html = layout(
        "Langganan segera berakhir",
        "Perpanjang agar akses tidak terputus.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">All-Access segera berakhir.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, paket <strong>${escapeHtml(data.planName ?? "All-Access")}</strong> berakhir pada ${escapeHtml(data.periodEnd ?? "-")}. Perpanjang untuk menjaga akses ke katalog.</p>
        <div style="margin-top:18px">${button("Perpanjang All-Access", `${env.APP_BASE_URL}/all-access`)}</div>`,
      );
      return { subject: "Perpanjang All-Access TechVerse", html };
    }
    case "subscription_expired": {
      const html = layout(
        "All-Access berakhir",
        "Akses katalog berhenti.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">All-Access kamu berakhir.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, periode All-Access sudah berakhir. Produk yang sudah kamu unduh tetap ada, tetapi akses katalog berhenti.</p>
        <div style="margin-top:18px">${button("Aktifkan lagi", `${env.APP_BASE_URL}/all-access`)}</div>`,
      );
      return { subject: "All-Access TechVerse berakhir", html };
    }
    case "refund_processed": {
      const html = layout(
        "Refund diproses",
        "Pemberitahuan refund.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Refund sudah diproses.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Halo ${name}, refund untuk pesanan <strong>${escapeHtml(data.orderNumber ?? "")}</strong> sudah kami proses. ${escapeHtml(data.reason ?? "")}</p>
        <p style="color:${COLORS.muted};font-size:12px">Akses produk mengikuti kebijakan refund. Hubungi support jika ada pertanyaan.</p>`,
      );
      return { subject: "Refund pesanan TechVerse", html };
    }
    case "license_revoked": {
      const html = layout(
        "Lisensi dicabut",
        "Lisensi software dinonaktifkan.",
        `<h1 style="margin:0 0 8px;font-size:26px;letter-spacing:-.03em">Lisensi dinonaktifkan.</h1>
        <p style="color:${COLORS.muted};font-size:14px;line-height:22px">Lisensi <strong>${escapeHtml(data.code ?? "")}</strong> sudah tidak aktif. ${escapeHtml(data.reason ?? "")}</p>`,
      );
      return { subject: "Lisensi TechVerse dinonaktifkan", html };
    }
    default:
      return {
        subject: "TechVerse",
        html: layout("TechVerse", "Informasi dari TechVerse", `<p style="font-size:14px">Halo ${name}, ada informasi baru untuk akunmu.</p>`),
      };
  }
}
