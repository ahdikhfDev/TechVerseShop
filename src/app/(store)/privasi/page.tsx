import type { Metadata } from "next";
import { LegalPage } from "@/components/store/legal-page";

export const metadata: Metadata = { title: "Kebijakan privasi" };

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Kebijakan privasi"
      intro="Kami mengumpulkan data seminimal mungkin untuk menjalankan toko, memproses pembayaran, dan memberikan akses produk. Kami tidak menjual data pribadimu."
      updated="8 Desember 2026"
      sections={[
        {
          title: "Data yang kami kumpulkan",
          body: [
            "Data akun: nama, email, nomor telepon (opsional), dan hash password. Password asli tidak pernah disimpan.",
            "Data transaksi: produk yang dibeli, nominal, status pembayaran, dan metode pembayaran. Data kartu diproses sepenuhnya oleh Midtrans dan tidak melewati server kami.",
            "Data teknis: alamat IP, user agent, dan log akses untuk keamanan serta pencegahan penyalahgunaan.",
          ],
        },
        {
          title: "Cara kami memakai data",
          body: [
            "Memberikan akses produk, mengirim email pesanan dan tautan unduhan, memproses refund, serta memberikan dukungan.",
            "Mengirim update produk dan promo hanya jika kamu berlangganan. Kamu dapat berhenti kapan saja lewat tautan di email atau halaman akun.",
            "Mendeteksi kecurangan pembayaran dan melindungi akun.",
          ],
        },
        {
          title: "Penyimpanan dan keamanan",
          body: [
            "File produk disimpan di penyimpanan privat. Unduhan menggunakan tautan bertanda tangan yang berlaku singkat dan memiliki batas jumlah.",
            "Password disimpan sebagai hash Argon2id. Sesi menggunakan cookie HttpOnly dengan SameSite Lax.",
            "Data transaksi disimpan sesuai kewajiban hukum dan kebutuhan operasional.",
          ],
        },
        {
          title: "Pihak ketiga",
          body: [
            "Midtrans untuk pemrosesan pembayaran, penyedia penyimpanan objek untuk file, dan penyedia email transaksional untuk pengiriman email.",
            "Kami hanya membagikan data yang diperlukan untuk layanan tersebut.",
          ],
        },
        {
          title: "Hak kamu",
          body: [
            "Kamu dapat meminta akses, koreksi, atau penghapusan data akun dengan menghubungi support. Penghapusan dapat dibatasi jika masih ada kewajiban hukum atau sengketa transaksi.",
          ],
        },
      ]}
    />
  );
}
