import type { Metadata } from "next";
import { LegalPage } from "@/components/store/legal-page";

export const metadata: Metadata = { title: "Syarat & ketentuan" };

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Syarat & ketentuan"
      intro="Ketentuan ini mengatur penggunaan situs dan pembelian produk digital di TechVerse. Dengan membuat akun atau melakukan pembelian, kamu menyetujui ketentuan di bawah."
      updated="8 Desember 2026"
      sections={[
        {
          title: "1. Akun",
          body: [
            "Kamu bertanggung jawab menjaga kerahasiaan password dan aktivitas yang terjadi di akunmu. Gunakan email aktif dan password yang kuat minimal 12 karakter.",
            "Kami dapat menonaktifkan akun yang terbukti menyalahgunakan akses, membagikan file, atau melakukan kecurangan pembayaran.",
          ],
        },
        {
          title: "2. Pembelian dan akses",
          body: [
            "Produk digital dijual dalam Rupiah (IDR). Harga yang ditampilkan adalah harga final termasuk pajak yang berlaku.",
            "Setelah pembayaran terkonfirmasi, akses produk, tautan unduhan, dan lisensi (jika ada) aktif otomatis. Akses bersifat pribadi dan tidak dapat dipindahtangankan.",
            "Pesanan yang belum dibayar akan kedaluwarsa dalam 60 menit. Kamu dapat membuat pesanan baru setelahnya.",
          ],
        },
        {
          title: "3. Lisensi produk",
          body: [
            "Setiap produk memiliki ketentuan lisensi masing-masing. Secara umum, lisensi memberi hak kepada satu pengguna untuk memakai aset pada proyek pribadi maupun komersial.",
            "Kamu dilarang menjual ulang, membagikan ulang, atau mendistribusikan file asli sebagai produk sendiri. Lisensi software dapat memiliki batas aktivasi perangkat.",
          ],
        },
        {
          title: "4. All-Access",
          body: [
            "All-Access adalah langganan yang membuka produk berlabel All-Access selama periode aktif. Langganan tidak diperpanjang otomatis dan tidak menyimpan mandat pembayaran.",
            "File yang sudah diunduh tetap dapat dipakai setelah langganan berakhir. Akses unduhan baru dan akses katalog berhenti saat periode berakhir.",
          ],
        },
        {
          title: "5. Refund",
          body: [
            "Produk digital yang sudah diunduh umumnya tidak dapat direfund. Refund dapat dipertimbangkan jika file rusak, tidak dapat diakses, atau tidak sesuai deskripsi.",
            "Lihat kebijakan refund untuk alur lengkapnya.",
          ],
        },
        {
          title: "6. Perubahan",
          body: [
            "Kami dapat memperbarui ketentuan ini dari waktu ke waktu. Perubahan penting akan diumumkan di situs atau melalui email.",
          ],
        },
      ]}
    />
  );
}
