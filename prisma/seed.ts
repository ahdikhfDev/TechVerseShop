import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createId } from "@paralleldrive/cuid2";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { strToU8, zipSync } from "fflate";

const prisma = new PrismaClient();
const id = (prefix: string) => `${prefix}_${createId()}`;
const now = new Date();
const days = (count: number) => count * 86_400_000;
const daysAgo = (count: number) => new Date(now.getTime() - days(count));

const PASSWORD_HASH_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

const categories = [
  { slug: "template-ui", name: "Template & UI Kit", icon: "layout", description: "UI kit, template web, dan dokumen siap pakai.", sortOrder: 1 },
  { slug: "ebook", name: "E-book & Panduan", icon: "book", description: "Panduan ringkas yang langsung bisa dipraktikkan.", sortOrder: 2 },
  { slug: "course", name: "Course", icon: "graduation", description: "Kelas terstruktur dengan modul dan latihan.", sortOrder: 3 },
  { slug: "software", name: "Software & Tools", icon: "app", description: "Starter kit dan tools dengan lisensi.", sortOrder: 4 },
  { slug: "preset", name: "Preset & Aset", icon: "palette", description: "Ikon, preset motion, dan aset visual.", sortOrder: 5 },
  { slug: "bundle", name: "Bundle", icon: "package", description: "Paket hemat berisi beberapa produk.", sortOrder: 6 },
];

interface FaqSeed {
  question: string;
  answer: string;
}

interface ProductSeed {
  slug: string;
  title: string;
  kind: "template" | "preset" | "ebook" | "course" | "software" | "bundle";
  category: string;
  short: string;
  description: string;
  price: number;
  compareAt?: number;
  featured?: boolean;
  sales: number;
  license?: boolean;
  downloadLimit?: number;
  version: string;
  tags: string[];
  file?: { name: string; label: string };
  faqs?: FaqSeed[];
  modules?: Array<{ title: string; lessons: Array<{ slug: string; title: string; minutes: number; preview?: boolean; content: string }> }>;
  bundle?: string[];
}

const commonFaqs: FaqSeed[] = [
  {
    question: "Bagaimana cara mengakses file setelah membeli?",
    answer:
      "Setelah pembayaran terkonfirmasi, tautan unduhan aktif otomatis di halaman pesanan dan library. Tautan bersifat privat, punya batas waktu, dan bisa dibuat ulang kapan saja dari library.",
  },
  {
    question: "Apakah produk ini mendapat update?",
    answer:
      "Ya. Update minor untuk versi yang kamu beli tersedia di library tanpa biaya tambahan. Kami mengirim email jika ada perubahan penting.",
  },
  {
    question: "Bolehkah dipakai untuk proyek komersial?",
    answer:
      "Boleh untuk satu pengguna dan proyek komersial sesuai lisensi standar. Kamu tidak boleh menjual ulang atau membagikan file aslinya.",
  },
];

const lessonContent = (title: string, body: string[]) =>
  `<p><strong>${title}</strong></p>${body.map((paragraph) => `<p>${paragraph}</p>`).join("")}<ul><li>Tonton video singkat di atas.</li><li>Kerjakan latihan di worksheet.</li><li>Tandai selesai jika sudah paham.</li></ul>`;

const products: ProductSeed[] = [
  {
    slug: "aurora-ui-kit",
    title: "Aurora UI Kit — 120+ Komponen Figma",
    kind: "template",
    category: "template-ui",
    short: "UI kit Figma lengkap dengan token warna, komponen responsif, dan 18 halaman siap pakai.",
    description:
      "<p>Aurora adalah UI kit Figma yang dibuat untuk tim produk yang ingin bergerak cepat tanpa mengorbankan konsistensi. Semua komponen memakai auto layout, variants, dan design token yang rapi.</p><h2>Yang kamu dapat</h2><ul><li>120+ komponen: button, form, navigation, table, chart, dan empty state.</li><li>18 halaman contoh: dashboard, onboarding, billing, dan settings.</li><li>Token warna, tipografi, spacing, dan radius yang siap diimpor.</li><li>Panduan penggunaan komponen dalam format PDF.</li></ul><h2>Cocok untuk</h2><p>Desainer produk, tim SaaS, dan freelancer yang butuh starting point berkualitas. File sumber menggunakan Figma variables sehingga mudah di-rebrand.</p><p><strong>Format:</strong> .fig (Figma), .pdf panduan, .zip aset ikon.</p>",
    price: 249000,
    compareAt: 399000,
    featured: true,
    sales: 482,
    version: "1.2.0",
    tags: ["Figma", "UI Kit", "Design System"],
    file: { name: "aurora-ui-kit-v1.2.zip", label: "Aurora UI Kit · Figma + panduan" },
    faqs: [
      ...commonFaqs,
      {
        question: "Butuh Figma versi berapa?",
        answer: "Disarankan Figma desktop atau browser versi terbaru karena memakai variables dan component properties.",
      },
    ],
  },
  {
    slug: "notion-founder-os",
    title: "Founder OS — Notion Workspace",
    kind: "template",
    category: "template-ui",
    short: "Sistem kerja Notion untuk founder: roadmap, CRM, keuangan, dan catatan investor.",
    description:
      "<p>Founder OS menyatukan pekerjaan harian founder dalam satu workspace Notion. Struktur sudah dipikirkan agar tidak berantakan setelah beberapa bulan.</p><h2>Modul</h2><ul><li>Roadmap produk dan pelacakan eksperimen.</li><li>CRM ringan untuk pipeline dan follow-up.</li><li>Cashflow, runway, dan catatan fundraising.</li><li>Weekly review dan decision log.</li></ul><p>Semua database memakai relasi yang rapi dan tampilan yang siap dipakai. Cukup duplikat template, lalu ganti nama workspace.</p>",
    price: 149000,
    compareAt: 199000,
    featured: true,
    sales: 731,
    version: "2.0.0",
    tags: ["Notion", "Produktivitas", "Founder"],
    file: { name: "founder-os-notion.zip", label: "Founder OS · Notion template" },
  },
  {
    slug: "nextjs-saas-starter",
    title: "SaaS Starter — Next.js 15 + Prisma",
    kind: "software",
    category: "software",
    short: "Starter kit produksi: auth, billing, admin, email queue, dan test yang sudah jalan.",
    description:
      "<p>Starter kit untuk meluncurkan SaaS dengan fondasi yang benar. Bukan sekadar boilerplate: alur auth, billing, webhook, dan admin sudah diuji.</p><h2>Fitur</h2><ul><li>Next.js 15 App Router, React 19, TypeScript strict.</li><li>Prisma + PostgreSQL, migrasi dan seed contoh.</li><li>Session cookie, Argon2id, verifikasi email, reset password.</li><li>Midtrans checkout dengan idempotency dan rekonsiliasi.</li><li>Admin dashboard dan audit log.</li><li>Vitest + Playwright smoke test.</li></ul><p>Lisensi mencakup 3 aktivasi perangkat. Source code lengkap, tanpa enkripsi, bisa dimodifikasi.</p>",
    price: 449000,
    compareAt: 699000,
    featured: true,
    sales: 214,
    license: true,
    downloadLimit: 3,
    version: "1.4.1",
    tags: ["Next.js", "Prisma", "SaaS"],
    file: { name: "saas-starter-v1.4.1.zip", label: "SaaS Starter · source code + docs" },
    faqs: [
      ...commonFaqs,
      {
        question: "Apakah termasuk update versi mayor?",
        answer: "Pembelian ini mencakup update 1.x. Versi mayor berikutnya ditawarkan sebagai upgrade terpisah.",
      },
      {
        question: "Berapa batas aktivasi lisensi?",
        answer: "Tiga perangkat. Kamu bisa memverifikasi lisensi lewat halaman Cek Lisensi.",
      },
    ],
  },
  {
    slug: "design-system-course",
    title: "Design System dari Nol",
    kind: "course",
    category: "course",
    short: "Course 9 lesson: audit UI, bangun token, komponen, dokumentasi, sampai adopsi tim.",
    description:
      "<p>Course ini menuntun kamu membangun design system yang benar-benar dipakai tim, bukan dokumen yang berdebu. Setiap modul punya latihan dan template kerja.</p><h2>Kurikulum</h2><ul><li>Fondasi: audit UI dan menyusun token.</li><li>Komponen: anatomi, state, dan aksesibilitas.</li><li>Handoff: dokumentasi, versioning, dan adopsi.</li></ul><p>Durasi total ±3,5 jam. Cocok untuk desainer yang ingin naik ke level sistem, atau engineer yang sering merapikan UI.</p>",
    price: 349000,
    compareAt: 499000,
    featured: true,
    sales: 305,
    version: "1.0.0",
    tags: ["Design System", "Figma", "Course"],
    file: { name: "design-system-course-resources.zip", label: "Worksheet & resource course" },
    modules: [
      {
        title: "Modul 1 · Fondasi",
        lessons: [
          { slug: "kenapa-design-system", title: "Kenapa design system sering gagal", minutes: 8, preview: true, content: lessonContent("Mulai dari masalah, bukan komponen", ["Design system yang gagal biasanya dimulai dari library komponen, bukan dari masalah tim. Di lesson ini kita memetakan masalah nyata: inkonsistensi, handoff yang mahal, dan keputusan yang diulang.", "Tuliskan tiga masalah UI yang paling sering muncul di timmu. Simpan catatan ini untuk audit di lesson berikutnya."]) },
          { slug: "audit-ui", title: "Audit UI yang ada", minutes: 11, content: lessonContent("Audit tanpa menghakimi", ["Audit bertujuan menemukan pola, bukan mencari kesalahan. Kita akan mengelompokkan layar berdasarkan tujuan, lalu mencatat variasi warna, spasi, dan komponen.", "Gunakan sheet audit yang ada di worksheet. Targetkan 10 layar untuk sesi pertama."]) },
          { slug: "token", title: "Token: warna, tipe, spasi", minutes: 14, content: lessonContent("Token adalah kontrak", ["Token membuat keputusan desain bisa dipakai ulang di Figma dan kode. Kita mulai dari sedikit token yang benar-benar dipakai, lalu berkembang sesuai kebutuhan.", "Buat tiga kelompok token: color, type, spacing. Hindari nama yang menempel pada nilai seperti red-500."]) },
        ],
      },
      {
        title: "Modul 2 · Komponen",
        lessons: [
          { slug: "anatomi-komponen", title: "Anatomi komponen", minutes: 12, content: lessonContent("Pisahkan struktur dan gaya", ["Komponen yang baik punya struktur jelas: container, konten, dan state. Kita membedah button, input, dan card menjadi bagian yang bisa dikomposisi.", "Refactor satu komponen yang paling sering dipakai. Catat state yang harus ada."]) },
          { slug: "button-form", title: "Button & form", minutes: 13, content: lessonContent("Komponen yang paling sering dipakai", ["Button dan form menentukan sebagian besar pengalaman produk. Kita bahas hierarchy, ukuran, state loading, validasi, dan pesan error.", "Uji komponenmu dengan keyboard dan screen reader."]) },
          { slug: "card-empty", title: "Card, table, dan empty state", minutes: 15, content: lessonContent("Merancang untuk data yang kosong", ["Empty state bukan hiasan. Ia membantu pengguna memahami langkah berikutnya. Kita akan membuat pola card dan table yang konsisten dengan empty state yang informatif.", "Buat satu empty state untuk fitur yang belum punya data."]) },
        ],
      },
      {
        title: "Modul 3 · Handoff",
        lessons: [
          { slug: "dokumentasi", title: "Dokumentasi yang dibaca orang", minutes: 10, content: lessonContent("Dokumentasi singkat dan tajam", ["Dokumentasi yang baik menjawab pertanyaan saat komponen dipakai: kapan dipakai, kapan tidak, dan bagaimana perilakunya. Kita membuat template satu halaman per komponen.", "Tulis dokumentasi untuk satu komponen. Minta rekan membacanya tanpa penjelasanmu."]) },
          { slug: "versioning", title: "Versioning & rilis", minutes: 9, content: lessonContent("Perubahan tanpa kepanikan", ["Design system juga butuh rilis. Kita bahas semantic versioning, changelog, dan cara mengomunikasikan breaking change.", "Buat changelog untuk perubahan terakhir yang kamu lakukan."]) },
          { slug: "adopsi", title: "Adopsi di tim", minutes: 12, content: lessonContent("Menjual sistem ke tim", ["Adopsi terjadi saat design system mempermudah pekerjaan, bukan menambah aturan. Kita menyusun rencana onboarding, office hour, dan metrik adopsi.", "Rancang satu ritual bulanan untuk tim desain dan engineering."]) },
        ],
      },
    ],
  },
  {
    slug: "icon-forge",
    title: "Icon Forge — 2.400 Ikon SVG",
    kind: "preset",
    category: "preset",
    short: "Set ikon outline konsisten, 24px grid, stroke 1.5, siap untuk web dan Figma.",
    description:
      "<p>Icon Forge adalah library ikon yang rapi untuk produk digital. Semua ikon digambar di grid 24px dengan stroke konsisten, sehingga mudah dicampur.</p><h2>Isi paket</h2><ul><li>2.400 ikon dalam 24 kategori.</li><li>Format SVG, Figma components, dan React package.</li><li>Varian outline dan filled untuk ikon utama.</li><li>Panduan penggunaan dan lisensi.</li></ul><p>Cocok untuk dashboard, landing page, dan aplikasi mobile. Nama file konsisten dan mudah dicari.</p>",
    price: 129000,
    compareAt: 179000,
    featured: true,
    sales: 903,
    version: "3.0.0",
    tags: ["Ikon", "SVG", "Figma"],
    file: { name: "icon-forge-v3.zip", label: "Icon Forge · SVG + Figma + React" },
  },
  {
    slug: "framer-portfolio-kit",
    title: "Framer Portfolio Kit",
    kind: "template",
    category: "template-ui",
    short: "Enam layout portfolio Framer dengan animasi halus, CMS, dan halaman studi kasus.",
    description:
      "<p>Portfolio yang membuat karya terlihat sebagus aslinya. Enam layout Framer siap pakai, semuanya responsif dan memakai CMS untuk studi kasus.</p><h2>Termasuk</h2><ul><li>Home, work index, studi kasus, about, dan contact.</li><li>Animasi scroll dan hover yang halus.</li><li>CMS collection untuk proyek dan testimoni.</li><li>Panduan publish ke domain sendiri.</li></ul>",
    price: 179000,
    compareAt: 249000,
    sales: 318,
    version: "1.1.0",
    tags: ["Framer", "Portfolio", "No-code"],
    file: { name: "framer-portfolio-kit.zip", label: "Framer Portfolio Kit · project file" },
  },
  {
    slug: "sql-interview-ebook",
    title: "SQL untuk Analis — E-book + Latihan",
    kind: "ebook",
    category: "ebook",
    short: "Belajar SQL dari query dasar sampai window function dengan 60 soal latihan.",
    description:
      "<p>E-book 96 halaman yang ditulis untuk analis data yang perlu SQL setiap hari. Penjelasan singkat, contoh query nyata, dan latihan bertingkat.</p><h2>Materi</h2><ul><li>SELECT, JOIN, GROUP BY, dan subquery.</li><li>Window function dan analisis cohort.</li><li>Query optimization dasar.</li><li>60 soal latihan dengan pembahasan.</li></ul><p>Dataset latihan disertakan dalam bentuk SQL dan CSV.</p>",
    price: 99000,
    compareAt: 149000,
    sales: 529,
    version: "2.1.0",
    tags: ["SQL", "Data", "E-book"],
    file: { name: "sql-untuk-analis-v2.1.zip", label: "E-book PDF + dataset latihan" },
  },
  {
    slug: "motion-presets-vol2",
    title: "Motion Presets Vol. 2",
    kind: "preset",
    category: "preset",
    short: "40 preset motion untuk After Effects dan CapCut: transisi, text reveal, dan UI motion.",
    description:
      "<p>Kumpulan preset motion yang dibuat untuk konten produk dan sosial media. Cukup drag, ganti teks, lalu render.</p><h2>Isi paket</h2><ul><li>40 preset: transisi, text reveal, lower third, dan UI motion.</li><li>After Effects CC 2022+ dan CapCut template.</li><li>Panduan import dan tips timing.</li></ul><p>Semua preset memakai warna netral sehingga mudah disesuaikan dengan brand kamu.</p>",
    price: 159000,
    compareAt: 219000,
    sales: 267,
    version: "2.0.0",
    tags: ["After Effects", "CapCut", "Motion"],
    file: { name: "motion-presets-vol2.zip", label: "Motion Presets Vol. 2 · project files" },
  },
  {
    slug: "freelance-contract-pack",
    title: "Freelance Contract & Invoice Pack",
    kind: "template",
    category: "template-ui",
    short: "Template kontrak, proposal, invoice, dan email klien dalam format Notion dan DOCX.",
    description:
      "<p>Paket dokumen untuk freelancer yang ingin terlihat profesional dan terlindungi. Ditulis dalam Bahasa Indonesia, mudah disesuaikan.</p><h2>Termasuk</h2><ul><li>Kontrak kerja freelancer (DOCX + Notion).</li><li>Proposal proyek dan estimasi biaya.</li><li>Invoice dengan panduan pajak dasar.</li><li>Template email follow-up dan penagihan.</li></ul><p>Bukan pengganti nasihat hukum, tetapi starting point yang jauh lebih rapi daripada dokumen kosong.</p>",
    price: 119000,
    sales: 441,
    version: "1.3.0",
    tags: ["Freelance", "Kontrak", "Notion"],
    file: { name: "freelance-contract-pack.zip", label: "Contract Pack · DOCX + Notion" },
  },
  {
    slug: "product-photography-course",
    title: "Product Photography untuk E-commerce",
    kind: "course",
    category: "course",
    short: "Course 6 lesson: setup kamera, lighting, styling, dan editing foto produk dengan HP.",
    description:
      "<p>Foto produk yang baik tidak selalu butuh studio mahal. Course ini menunjukkan setup minimalis yang bisa dipakai di rumah, termasuk dengan kamera HP.</p><h2>Kurikulum</h2><ul><li>Setup: kamera, lensa, lighting, dan background.</li><li>Eksekusi: flat lay, model produk, dan detail shot.</li><li>Editing warna dan eksport untuk marketplace.</li></ul><p>Semua latihan memakai objek sehari-hari. Tidak perlu lighting profesional untuk mulai.</p>",
    price: 279000,
    compareAt: 399000,
    sales: 208,
    version: "1.0.0",
    tags: ["Fotografi", "E-commerce", "Course"],
    file: { name: "product-photography-resources.zip", label: "Checklist & preset editing" },
    modules: [
      {
        title: "Modul 1 · Setup",
        lessons: [
          { slug: "kamera-lensa", title: "Kamera dan lensa yang cukup", minutes: 9, preview: true, content: lessonContent("Alat secukupnya", ["Kamu tidak perlu kamera mahal. Kita bahas jarak fokus, focal length, dan kapan HP sudah cukup.", "Uji foto dengan objek yang sama pada tiga jarak berbeda."]) },
          { slug: "lighting", title: "Lighting satu sumber", minutes: 12, content: lessonContent("Satu lampu, banyak kemungkinan", ["Pelajari posisi cahaya utama, reflektor sederhana, dan cara menghindari bayangan keras.", "Gunakan jendela sebagai sumber cahaya utama selama latihan."]) },
          { slug: "background-prop", title: "Background dan prop", minutes: 8, content: lessonContent("Kurangi, jangan tambah", ["Background yang tenang membuat produk menonjol. Kita memilih tekstur dan prop yang mendukung cerita produk.", "Coba tiga background berbeda untuk satu produk."]) },
        ],
      },
      {
        title: "Modul 2 · Eksekusi",
        lessons: [
          { slug: "flat-lay", title: "Flat lay yang rapi", minutes: 11, content: lessonContent("Komposisi dari atas", ["Atur grid, ruang negatif, dan hierarki objek. Kita juga membahas cara mengambil beberapa varian dalam satu sesi.", "Buat satu flat lay dengan maksimal lima objek."]) },
          { slug: "model-produk", title: "Model produk dan angle", minutes: 13, content: lessonContent("Angle yang menjual", ["Tentukan angle utama, detail, dan skala. Untuk fashion, kita bahas pose dan crop yang konsisten.", "Ambil lima angle untuk satu produk."]) },
          { slug: "editing-warna", title: "Editing warna dan eksport", minutes: 10, content: lessonContent("Konsisten, bukan over-edit", ["Koreksi white balance, exposure, dan warna agar konsisten dengan katalog. Kita juga menyiapkan preset eksport marketplace.", "Bandingkan foto sebelum dan sesudah edit pada layar yang sama."]) },
        ],
      },
    ],
  },
  {
    slug: "starter-bundle",
    title: "Builder Starter Bundle",
    kind: "bundle",
    category: "bundle",
    short: "Aurora UI Kit + Founder OS + Icon Forge dalam satu paket hemat.",
    description:
      "<p>Tiga produk yang paling sering dibeli bersamaan, sekarang dalam satu bundle. Cocok untuk founder atau freelancer yang ingin langsung punya fondasi desain dan operasional.</p><h2>Isi bundle</h2><ul><li>Aurora UI Kit — 120+ komponen Figma.</li><li>Founder OS — workspace Notion untuk operasional.</li><li>Icon Forge — 2.400 ikon SVG.</li></ul><p>Hemat 40% dibanding membeli satuan. Setiap produk tetap punya akses dan file sendiri.</p>",
    price: 549000,
    compareAt: 897000,
    featured: true,
    sales: 156,
    version: "1.0.0",
    tags: ["Bundle", "Hemat", "Figma"],
    bundle: ["aurora-ui-kit", "notion-founder-os", "icon-forge"],
  },
  {
    slug: "clean-code-checklist",
    title: "Clean Code Checklist",
    kind: "ebook",
    category: "ebook",
    short: "Checklist 48 halaman untuk review kode: naming, error handling, test, dan refactor aman.",
    description:
      "<p>Checklist ringkas yang bisa dipakai saat code review. Ditulis untuk engineer yang ingin kode lebih mudah dirawat tanpa dogma berlebihan.</p><h2>Isi</h2><ul><li>Naming dan struktur fungsi.</li><li>Error handling dan logging.</li><li>Test yang berguna, bukan sekadar coverage.</li><li>Refactor bertahap dan rollback.</li></ul><p>Setiap bagian punya contoh before/after dan daftar periksa singkat.</p>",
    price: 79000,
    compareAt: 119000,
    sales: 1204,
    version: "1.2.0",
    tags: ["Clean Code", "Engineering", "E-book"],
    file: { name: "clean-code-checklist.zip", label: "E-book PDF + checklist" },
  },
  {
    slug: "dashboard-kit-fintech",
    title: "Fintech Dashboard Kit",
    kind: "template",
    category: "template-ui",
    short: "Dashboard fintech dengan 40 komponen data, chart, dan alur verifikasi KYC.",
    description:
      "<p>Kit dashboard untuk produk finansial: ringkasan saldo, transaksi, chart, dan alur verifikasi pengguna. Semua komponen memakai auto layout dan token.</p><h2>Termasuk</h2><ul><li>40 komponen data dan chart.</li><li>Alur KYC dan empty state.</li><li>Halaman transaksi dan laporan.</li><li>Panduan aksesibilitas kontras.</li></ul>",
    price: 299000,
    compareAt: 449000,
    sales: 189,
    version: "1.0.0",
    tags: ["Figma", "Fintech", "Dashboard"],
    file: { name: "fintech-dashboard-kit.zip", label: "Fintech Dashboard · Figma" },
  },
  {
    slug: "api-security-ebook",
    title: "API Security Notes",
    kind: "ebook",
    category: "ebook",
    short: "Panduan praktis mengamankan API: auth, rate limit, idempotency, dan audit log.",
    description:
      "<p>Catatan dari pengalaman membangun API produksi. Fokus pada keputusan praktis dan kesalahan yang sering terjadi.</p><h2>Materi</h2><ul><li>Session vs token, dan kapan memakai keduanya.</li><li>Rate limit, CSRF, dan idempotency.</li><li>Webhook signature dan rekonsiliasi.</li><li>Audit log dan pemisahan akses.</li></ul><p>Disertai checklist keamanan sebelum rilis.</p>",
    price: 89000,
    compareAt: 129000,
    sales: 377,
    version: "1.1.0",
    tags: ["Security", "API", "E-book"],
    file: { name: "api-security-notes.zip", label: "E-book PDF + checklist" },
  },
];

const collections = [
  {
    slug: "designer-starter",
    title: "Designer Starter Pack",
    description: "Fondasi desain produk: UI kit, ikon, portfolio, dan motion.",
    coverUrl: "/covers/collection-designer-starter.svg",
    sortOrder: 1,
    slugs: ["aurora-ui-kit", "icon-forge", "framer-portfolio-kit", "motion-presets-vol2"],
  },
  {
    slug: "ship-faster",
    title: "Ship Faster",
    description: "Toolkit untuk membangun dan merilis produk lebih cepat.",
    coverUrl: "/covers/collection-ship-faster.svg",
    sortOrder: 2,
    slugs: ["nextjs-saas-starter", "notion-founder-os", "clean-code-checklist", "api-security-ebook"],
  },
  {
    slug: "new-year-reset",
    title: "New Year Reset",
    description: "Rapikan cara kerja dan mulai tahun dengan sistem yang lebih tenang.",
    coverUrl: "/covers/collection-new-year-reset.svg",
    sortOrder: 3,
    slugs: ["notion-founder-os", "design-system-course", "freelance-contract-pack", "product-photography-course"],
  },
];

function zipFor(product: ProductSeed): Buffer {
  const readme = `TECHVERSE — ${product.title}
Versi ${product.version}
Lisensi ${product.slug}

Terima kasih sudah membeli produk demo TechVerse.

File ini dibuat otomatis untuk keperluan demo. Di lingkungan produksi,
file produk asli disimpan di bucket privat dan hanya bisa diunduh lewat
tautan bertanda tangan yang berlaku singkat.

Isi paket:
- README.txt
- LICENSE.txt
- resources/checklist.md

Butuh bantuan? support@techverse.local
`;
  const license = `LISENSI PENGGUNAAN — ${product.title}

1. Lisensi diberikan untuk satu pengguna.
2. Aset boleh dipakai untuk proyek pribadi maupun komersial.
3. Dilarang menjual ulang, membagikan ulang, atau mendistribusikan file asli.
4. Dilarang mengklaim sebagai karya sendiri.
5. Lisensi tidak dapat dipindahtangankan.

TechVerse · ${new Date().getFullYear()}
`;
  const checklist = `# ${product.title} — checklist demo\n\n- [ ] Baca panduan\n- [ ] Sesuaikan brand\n- [ ] Simpan versi\n`;
  return Buffer.from(
    zipSync({
      "README.txt": strToU8(readme),
      "LICENSE.txt": strToU8(license),
      "resources/checklist.md": strToU8(checklist),
    }),
  );
}

async function main() {
  console.log("Resetting demo data…");
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      audit_logs, download_events, download_grants, license_activations,
      license_keys, entitlements, lesson_progress, lessons, course_modules,
      refunds, payment_events, payments, coupon_redemptions, order_items,
      orders, subscriptions, subscription_plans, coupons, email_logs, jobs,
      sessions, email_verification_tokens, password_reset_tokens,
      support_messages, newsletter_subscribers, settings, banners,
      collection_products, collections, product_tags, tags, product_faqs,
      product_media, product_files, product_releases, bundle_items,
      product_prices, products, product_categories, carts, users
    RESTART IDENTITY CASCADE;
  `);

  const [adminHash, supportHash, customerHash] = await Promise.all([
    hash("techverse-admin-2026", PASSWORD_HASH_OPTIONS),
    hash("techverse-support-2026", PASSWORD_HASH_OPTIONS),
    hash("techverse-customer-2026", PASSWORD_HASH_OPTIONS),
  ]);

  const admin = await prisma.user.create({
    data: {
      id: id("usr"),
      email: "admin@techverse.local",
      name: "Admin TechVerse",
      passwordHash: adminHash,
      role: "admin",
      emailVerifiedAt: daysAgo(40),
      lastLoginAt: daysAgo(0.2),
    },
  });
  const support = await prisma.user.create({
    data: {
      id: id("usr"),
      email: "support@techverse.local",
      name: "Support TechVerse",
      passwordHash: supportHash,
      role: "support",
      emailVerifiedAt: daysAgo(38),
    },
  });
  const customer = await prisma.user.create({
    data: {
      id: id("usr"),
      email: "customer@techverse.local",
      name: "Rani Putri",
      phone: "081234567890",
      passwordHash: customerHash,
      role: "customer",
      emailVerifiedAt: daysAgo(20),
      lastLoginAt: daysAgo(0.1),
    },
  });
  const extraCustomers = await Promise.all(
    [
      ["budi@techverse.local", "Budi Santoso"],
      ["sinta@techverse.local", "Sinta Dewi"],
      ["arif@techverse.local", "Arif Nugroho"],
      ["maya@techverse.local", "Maya Lestari"],
      ["dimas@techverse.local", "Dimas Prakoso"],
    ].map(([email, name], index) =>
      prisma.user.create({
        data: {
          id: id("usr"),
          email,
          name,
          passwordHash: customerHash,
          role: "customer",
          emailVerifiedAt: daysAgo(18 - index * 2),
          createdAt: daysAgo(24 - index * 3),
        },
      }),
    ),
  );
  const customers = [customer, ...extraCustomers];
  console.log(`Users: ${admin.email}, ${support.email}, ${customer.email} (+${extraCustomers.length})`);

  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const created = await prisma.productCategory.create({
      data: {
        id: id("cat"),
        slug: category.slug,
        name: category.name,
        description: category.description,
        icon: category.icon,
        sortOrder: category.sortOrder,
        isActive: true,
      },
    });
    categoryIds.set(category.slug, created.id);
  }

  const tagIds = new Map<string, string>();
  for (const name of [...new Set(products.flatMap((product) => product.tags))]) {
    const tag = await prisma.tag.create({
      data: { id: id("tag"), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name },
    });
    tagIds.set(name, tag.id);
  }

  const productIds = new Map<string, string>();
  const fileKeys = new Map<string, string>();

  for (const [index, product] of products.entries()) {
    const created = await prisma.product.create({
      data: {
        id: id("prd"),
        slug: product.slug,
        title: product.title,
        kind: product.kind,
        status: "published",
        shortDescription: product.short,
        description: product.description,
        categoryId: categoryIds.get(product.category)!,
        coverUrl: `/covers/${product.slug}.svg`,
        includedInSubscription: product.kind !== "software" && product.slug !== "starter-bundle",
        licenseRequired: product.license ?? false,
        licenseText: product.license
          ? "Lisensi satu pengguna, maksimal 3 aktivasi perangkat. Boleh dimodifikasi untuk proyek sendiri."
          : null,
        downloadLimit: product.downloadLimit ?? 5,
        maxActivations: 3,
        version: product.version,
        salesCount: product.sales,
        featured: product.featured ?? false,
        publishedAt: daysAgo(30 - index * 1.5),
        seoTitle: product.title.slice(0, 60),
        seoDescription: product.short.slice(0, 155),
        tags: { create: product.tags.map((tag) => ({ tagId: tagIds.get(tag)! })) },
        prices: {
          create: {
            id: id("prc"),
            currency: "IDR",
            amount: product.price,
            compareAtAmount: product.compareAt ?? null,
            isActive: true,
          },
        },
        faqs: {
          create: (product.faqs ?? commonFaqs).map((faq, order) => ({
            id: id("faq"),
            question: faq.question,
            answer: faq.answer,
            sortOrder: order,
          })),
        },
        media: {
          create: [
            { id: id("med"), url: `/covers/${product.slug}.svg`, alt: product.title, type: "image", sortOrder: 0, isPreview: true },
          ],
        },
      },
    });
    productIds.set(product.slug, created.id);

    if (product.modules) {
      for (const [moduleIndex, module] of product.modules.entries()) {
        const courseModule = await prisma.courseModule.create({
          data: {
            id: id("mod"),
            productId: created.id,
            title: module.title,
            sortOrder: moduleIndex,
          },
        });
        for (const [lessonIndex, lesson] of module.lessons.entries()) {
          await prisma.lesson.create({
            data: {
              id: id("lsn"),
              moduleId: courseModule.id,
              slug: lesson.slug,
              title: lesson.title,
              content: lesson.content,
              durationSeconds: lesson.minutes * 60,
              isPreview: lesson.preview ?? false,
              sortOrder: lessonIndex,
            },
          });
        }
      }
    }

    if (product.file) {
      const key = `products/${product.slug}/${product.file.name}`;
      const target = path.join(process.cwd(), "storage", key);
      mkdirSync(path.dirname(target), { recursive: true });
      const buffer = zipFor(product);
      writeFileSync(target, buffer);
      const release = await prisma.productRelease.create({
        data: {
          id: id("rel"),
          productId: created.id,
          version: product.version,
          notes: "Rilis awal untuk demo.",
          isDefault: true,
          status: "active",
        },
      });
      await prisma.productFile.create({
        data: {
          id: id("fil"),
          productId: created.id,
          releaseId: release.id,
          label: product.file.label,
          objectKey: key,
          sizeBytes: BigInt(buffer.byteLength),
          contentType: "application/zip",
          isPreview: false,
          sortOrder: 0,
        },
      });
      fileKeys.set(product.slug, key);
    }
  }

  for (const product of products) {
    if (!product.bundle) continue;
    const bundleId = productIds.get(product.slug)!;
    for (const [order, slug] of product.bundle.entries()) {
      await prisma.bundleItem.create({
        data: {
          id: id("bnd"),
          bundleId,
          includedProductId: productIds.get(slug)!,
          sortOrder: order,
        },
      });
    }
  }

  for (const collection of collections) {
    const created = await prisma.collection.create({
      data: {
        id: id("col"),
        slug: collection.slug,
        title: collection.title,
        description: collection.description,
        coverUrl: collection.coverUrl,
        sortOrder: collection.sortOrder,
      },
    });
    for (const [order, slug] of collection.slugs.entries()) {
      await prisma.collectionProduct.create({
        data: {
          collectionId: created.id,
          productId: productIds.get(slug)!,
          sortOrder: order,
        },
      });
    }
  }

  const plans = await Promise.all([
    prisma.subscriptionPlan.create({
      data: {
        id: id("pln"),
        slug: "all-access-monthly",
        name: "All-Access Bulanan",
        interval: "monthly",
        price: 99000,
        benefits: [
          "Akses semua produk All-Access",
          "Unduh langsung dari library",
          "Lisensi tetap setelah berhenti",
          "Batalkan kapan saja",
        ],
      },
    }),
    prisma.subscriptionPlan.create({
      data: {
        id: id("pln"),
        slug: "all-access-yearly",
        name: "All-Access Tahunan",
        interval: "yearly",
        price: 899000,
        benefits: [
          "Semua benefit bulanan",
          "Hemat 24% dibanding bulanan",
          "Prioritas support",
          "Invoice tahunan",
        ],
      },
    }),
  ]);

  await prisma.coupon.createMany({
    data: [
      {
        id: id("cpn"),
        code: "LAUNCH25",
        type: "percent",
        value: 25,
        minSubtotal: 100000,
        maxUses: 500,
        usedCount: 0,
        startsAt: daysAgo(1),
        endsAt: new Date(now.getTime() + days(60)),
        scope: "all",
        isActive: true,
      },
      {
        id: id("cpn"),
        code: "HEMAT50",
        type: "fixed",
        value: 50000,
        minSubtotal: 300000,
        maxUses: 200,
        usedCount: 0,
        startsAt: daysAgo(1),
        endsAt: new Date(now.getTime() + days(30)),
        scope: "all",
        isActive: true,
      },
      {
        id: id("cpn"),
        code: "ICON20",
        type: "percent",
        value: 20,
        minSubtotal: null,
        maxUses: 100,
        usedCount: 0,
        startsAt: daysAgo(1),
        endsAt: new Date(now.getTime() + days(30)),
        scope: "product",
        productId: productIds.get("icon-forge")!,
        isActive: true,
      },
    ],
  });

  await prisma.banner.createMany({
    data: [
      {
        id: id("bnr"),
        eyebrow: "Baru",
        title: "All-Access: semua produk, satu langganan",
        subtitle: "Mulai Rp99.000 per bulan. Batalkan kapan saja.",
        ctaLabel: "Mulai All-Access",
        ctaUrl: "/all-access",
        backgroundColor: "#101010",
        sortOrder: 0,
        isActive: true,
      },
      {
        id: id("bnr"),
        eyebrow: "Promo",
        title: "Hemat 25% pembelian pertama",
        subtitle: "Pakai kode LAUNCH25 di checkout.",
        ctaLabel: "Jelajahi katalog",
        ctaUrl: "/produk",
        backgroundColor: "#C60108",
        sortOrder: 1,
        isActive: true,
      },
    ],
  });

  const settings: Array<[string, string | number | boolean]> = [
    ["storeName", "TechVerse"],
    ["tagline", "Discover. Shop. Upgrade."],
    ["supportEmail", "support@techverse.local"],
    ["currency", "IDR"],
    ["downloadLimit", 5],
    ["grantTtlHours", 72],
    ["orderExpiryMinutes", 60],
    ["graceDays", 3],
    ["newsletterEnabled", true],
  ];
  for (const [key, value] of settings) {
    await prisma.setting.create({
      data: { id: id("set"), key, value: value as never, updatedByUserId: admin.id },
    });
  }

  const subscription = await prisma.subscription.create({
    data: {
      id: id("sub"),
      userId: customer.id,
      planId: plans[0].id,
      status: "active",
      currentPeriodStart: daysAgo(10),
      currentPeriodEnd: new Date(now.getTime() + days(20)),
      startedAt: daysAgo(10),
    },
  });

  await prisma.newsletterSubscriber.createMany({
    data: [
      { id: id("nws"), email: customer.email, source: "register" },
      { id: id("nws"), email: "budi@techverse.local", source: "checkout" },
      { id: id("nws"), email: "hello@studioarun.com", source: "home" },
      { id: id("nws"), email: "maya@techverse.local", source: "register" },
    ],
  });

  await prisma.supportMessage.createMany({
    data: [
      {
        id: id("sup"),
        name: "Sinta Dewi",
        email: "sinta@techverse.local",
        orderNumber: "TV-DEMO-0008",
        message: "File course-nya bisa diunduh ulang? Tautan di email saya sudah kedaluwarsa.",
        status: "open",
        userId: customers[2].id,
        createdAt: daysAgo(0.4),
      },
      {
        id: id("sup"),
        name: "Guest",
        email: "hello@studioarun.com",
        message: "Apakah bisa terima invoice atas nama perusahaan?",
        status: "replied",
        repliedAt: daysAgo(1),
        createdAt: daysAgo(2),
      },
    ],
  });

  interface DemoOrderInput {
    number: string;
    user: (typeof customers)[number];
    productSlugs: string[];
    daysAgo: number;
    status?: "fulfilled" | "pending_payment" | "refunded";
    couponCode?: string | null;
    refund?: { amount: number; status: "requested" | "processed"; reason: string };
  }

  const orderSeeds: DemoOrderInput[] = [
    { number: "TV-DEMO-0001", user: customer, productSlugs: ["aurora-ui-kit", "icon-forge"], daysAgo: 12 },
    { number: "TV-DEMO-0002", user: customers[1], productSlugs: ["nextjs-saas-starter"], daysAgo: 9 },
    { number: "TV-DEMO-0003", user: customers[2], productSlugs: ["design-system-course"], daysAgo: 6 },
    { number: "TV-DEMO-0004", user: customers[3], productSlugs: ["starter-bundle"], daysAgo: 4 },
    { number: "TV-DEMO-0005", user: customers[4], productSlugs: ["sql-interview-ebook", "clean-code-checklist"], daysAgo: 2 },
    { number: "TV-DEMO-0006", user: customer, productSlugs: ["dashboard-kit-fintech"], daysAgo: 1 },
    { number: "TV-DEMO-0007", user: customers[1], productSlugs: ["motion-presets-vol2"], daysAgo: 0, status: "pending_payment" },
    {
      number: "TV-DEMO-0008",
      user: customers[2],
      productSlugs: ["product-photography-course"],
      daysAgo: 8,
      refund: { amount: 279000, status: "requested", reason: "Salah beli, ingin refund." },
    },
  ];

  const productBySlug = new Map(products.map((product) => [product.slug, product]));
  let licenseCounter = 0;

  for (const seed of orderSeeds) {
    const pending = seed.status === "pending_payment";
    const createdAt = daysAgo(seed.daysAgo);
    const items = seed.productSlugs.map((slug) => {
      const product = productBySlug.get(slug)!;
      return { product, productId: productIds.get(slug)!, id: id("oit") };
    });
    const subtotal = items.reduce((sum, item) => sum + item.product.price, 0);
    const total = subtotal;
    const order = await prisma.order.create({
      data: {
        id: id("ord"),
        orderNumber: seed.number,
        userId: seed.user.id,
        email: seed.user.email,
        name: seed.user.name,
        kind: "product",
        status: pending ? "pending_payment" : "fulfilled",
        currency: "IDR",
        subtotal,
        discountTotal: 0,
        total,
        idempotencyKey: `seed-${seed.number.toLowerCase()}`,
        requestHash: "seed",
        createdAt,
        expiresAt: pending ? new Date(now.getTime() + 40 * 60_000) : new Date(createdAt.getTime() + 60 * 60_000),
        paidAt: pending ? null : createdAt,
        fulfilledAt: pending ? null : createdAt,
        items: {
          create: items.map((item) => ({
            id: item.id,
            itemType: "product",
            productId: item.productId,
            titleSnapshot: item.product.title,
            productKind: item.product.kind,
            price: item.product.price,
            licenseRequired: item.product.license ?? false,
            downloadLimit: item.product.downloadLimit ?? 5,
            includedInSubscriptionSnapshot: item.product.kind !== "software" && item.product.slug !== "starter-bundle",
          })),
        },
        payments: {
          create: {
            id: id("pay"),
            provider: "midtrans",
            providerOrderId: `TV-${seed.number}-1`,
            attempt: 1,
            amount: total,
            status: pending ? "pending" : "paid",
            method: pending ? null : "qris",
            paidAt: pending ? null : createdAt,
            expiresAt: new Date(createdAt.getTime() + 60 * 60_000),
            snapRedirectUrl: pending ? `/order/${seed.number}?mockPayment=1` : null,
          },
        },
      },
    });

    if (!pending && seed.status !== "refunded") {
      for (const item of items) {
        const entitlement = await prisma.entitlement.create({
          data: {
            id: id("ent"),
            userId: seed.user.id,
            email: seed.user.email,
            productId: item.productId,
            sourceType: "purchase",
            orderItemId: item.id,
            grantedAt: createdAt,
          },
        });
        if (item.product.license) {
          licenseCounter += 1;
          await prisma.licenseKey.create({
            data: {
              id: id("lic"),
              productId: item.productId,
              entitlementId: entitlement.id,
              key: `TV-DEMO-${String(licenseCounter).padStart(2, "0")}KM-4QXR-8T1A`,
              status: "active",
              maxActivations: 3,
              activationsUsed: 0,
              createdAt,
            },
          });
        }
        if (item.product.file) {
          await prisma.downloadGrant.create({
            data: {
              id: id("dgr"),
              entitlementId: entitlement.id,
              tokenHash: `seed-${createId()}`,
              expiresAt: new Date(now.getTime() + days(3)),
              maxDownloads: item.product.downloadLimit ?? 5,
              context: "email",
              createdAt,
            },
          });
        }
      }

      if (seed.productSlugs.includes("starter-bundle")) {
        const bundleProduct = productBySlug.get("starter-bundle")!;
        const bundleItem = await prisma.orderItem.findFirst({ where: { orderId: order.id, productId: productIds.get("starter-bundle")! } });
        if (bundleItem) {
          for (const slug of bundleProduct.bundle ?? []) {
            const included = productBySlug.get(slug)!;
            const entitlement = await prisma.entitlement.create({
              data: {
                id: id("ent"),
                userId: seed.user.id,
                email: seed.user.email,
                productId: productIds.get(slug)!,
                sourceType: "bundle",
                orderItemId: bundleItem.id,
                grantedAt: createdAt,
              },
            });
            if (included.file) {
              await prisma.downloadGrant.create({
                data: {
                  id: id("dgr"),
                  entitlementId: entitlement.id,
                  tokenHash: `seed-${createId()}`,
                  expiresAt: new Date(now.getTime() + days(3)),
                  maxDownloads: included.downloadLimit ?? 5,
                  context: "email",
                  createdAt,
                },
              });
            }
          }
        }
      }

      await prisma.emailLog.create({
        data: {
          id: id("eml"),
          orderId: order.id,
          userId: seed.user.id,
          toEmail: seed.user.email,
          template: "order_receipt",
          subject: `Pesanan ${seed.number} sudah aktif · TechVerse`,
          payload: { demo: true },
          status: "sent",
          sentAt: createdAt,
          createdAt,
        },
      });
    }

    if (pending) {
      await prisma.emailLog.create({
        data: {
          id: id("eml"),
          orderId: order.id,
          userId: seed.user.id,
          toEmail: seed.user.email,
          template: "order_receipt",
          subject: `Menunggu pembayaran ${seed.number}`,
          status: "queued",
          createdAt,
        },
      });
    }

    if (seed.refund) {
      const payment = await prisma.payment.findFirst({ where: { orderId: order.id } });
      if (payment) {
        await prisma.refund.create({
          data: {
            id: id("rfd"),
            orderId: order.id,
            paymentId: payment.id,
            amount: seed.refund.amount,
            reason: seed.refund.reason,
            status: seed.refund.status,
            requestedBy: "customer",
            createdAt: daysAgo(1),
          },
        });
      }
    }
  }

  const demoLicense = await prisma.licenseKey.findFirst({
    where: { productId: productIds.get("nextjs-saas-starter")! },
  });
  if (demoLicense) {
    await prisma.licenseActivation.create({
      data: {
        id: id("lac"),
        licenseId: demoLicense.id,
        instanceId: "demo-macbook",
        ip: "127.0.0.1",
      },
    });
    await prisma.licenseKey.update({
      where: { id: demoLicense.id },
      data: { activationsUsed: 1, lastVerifiedAt: daysAgo(2) },
    });
  }

  await prisma.auditLog.createMany({
    data: [
      {
        id: id("aud"),
        actorUserId: admin.id,
        action: "product.publish",
        entityType: "product",
        entityId: productIds.get("aurora-ui-kit")!,
        after: { slug: "aurora-ui-kit" },
        createdAt: daysAgo(15),
      },
      {
        id: id("aud"),
        actorUserId: admin.id,
        action: "coupon.create",
        entityType: "coupon",
        entityId: "seed-launch25",
        after: { code: "LAUNCH25" },
        createdAt: daysAgo(10),
      },
      {
        id: id("aud"),
        actorUserId: support.id,
        action: "order.note",
        entityType: "order",
        entityId: "TV-DEMO-0008",
        after: { message: "Menunggu keputusan refund." },
        createdAt: daysAgo(0.5),
      },
    ],
  });

  await prisma.job.create({
    data: {
      id: id("job"),
      type: "noop",
      payload: { demo: true },
      status: "queued",
      nextRunAt: new Date(now.getTime() + 60 * 60_000),
      dedupeKey: "seed-demo-job",
    },
  });

  console.log(`Categories: ${categories.length} · Products: ${products.length} · Collections: ${collections.length}`);
  console.log(`Orders: ${orderSeeds.length} · Plans: ${plans.length} · Coupons: 3`);
  console.log(`Subscription for ${customer.email} active until ${subscription.currentPeriodEnd.toISOString()}`);
  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
