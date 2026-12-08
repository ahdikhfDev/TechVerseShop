import type { Metadata } from "next";
import { LegalPage } from "@/components/store/legal-page";

export const metadata: Metadata = { title: "Kebijakan refund" };

export default function RefundPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Kebijakan refund"
      intro="Kami ingin kamu mendapatkan produk yang sesuai. Karena produk digital bersifat unik dan langsung dapat diunduh, kebijakan refund kami dibuat jelas dan adil untuk kedua pihak."
      updated="8 Desember 2026"
      sections={[
        {
          title: "Kapan refund dapat dipertimbangkan",
          body: [
            "File utama tidak dapat diunduh atau rusak setelah beberapa kali percobaan, dan tim support tidak dapat memperbaikinya.",
            "Produk yang diterima secara material berbeda dari deskripsi di halaman produk.",
            "Pembayaran ganda atau pembayaran masuk setelah pesanan kedaluwarsa — refund diproses otomatis.",
          ],
        },
        {
          title: "Kapan refund tidak berlaku",
          body: [
            "Kamu sudah mengunduh file dan produk berfungsi sesuai deskripsi.",
            "Kamu berubah pikiran setelah membeli produk digital.",
            "Kamu tidak memiliki perangkat atau software yang dibutuhkan, padahal kebutuhan tersebut tercantum di halaman produk.",
            "Langganan All-Access yang sudah berjalan; kamu dapat mematikan perpanjangan agar tidak ditagih lagi.",
          ],
        },
        {
          title: "Cara mengajukan",
          body: [
            "Kirim pesan lewat halaman Bantuan dengan nomor pesanan, alasan refund, dan bukti pendukung (tangkapan layar) bila ada.",
            "Tim support akan meninjau dalam 3 hari kerja. Jika disetujui, refund diproses ke metode pembayaran asal dalam 5–10 hari kerja, tergantung penyedia pembayaran.",
          ],
        },
        {
          title: "Konsekuensi refund",
          body: [
            "Jika refund penuh diproses, akses produk, lisensi, dan tautan unduhan untuk pesanan tersebut dicabut.",
            "Penyalahgunaan kebijakan refund dapat menyebabkan pembatasan akun.",
          ],
        },
      ]}
    />
  );
}
