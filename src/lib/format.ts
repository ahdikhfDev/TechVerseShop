export function initialOf(name: string): string {
  return (name.trim()[0] ?? "T").toUpperCase();
}

export function truncate(value: string, length = 80): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1)}…`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? singular)}`;
}

export function humanKind(kind: string): string {
  const labels: Record<string, string> = {
    template: "Template",
    preset: "Preset",
    ebook: "E-book",
    course: "Course",
    software: "Software",
    bundle: "Bundle",
  };
  return labels[kind] ?? kind;
}

export function humanStatus(status: string): string {
  const labels: Record<string, string> = {
    pending_payment: "Menunggu pembayaran",
    fulfilled: "Selesai",
    cancelled: "Dibatalkan",
    expired: "Kedaluwarsa",
    refunded: "Refund",
    partially_refunded: "Refund sebagian",
    active: "Aktif",
    revoked: "Dicabut",
    draft: "Draft",
    published: "Published",
    archived: "Arsip",
    paid: "Dibayar",
    failed: "Gagal",
    pending: "Pending",
    requested: "Diminta",
    approved: "Disetujui",
    rejected: "Ditolak",
    processed: "Diproses",
  };
  return labels[status] ?? status;
}
