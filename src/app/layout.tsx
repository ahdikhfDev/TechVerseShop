import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_BASE_URL ?? "http://localhost:3001"),
  applicationName: "TechDwiKuntoro",
  title: {
    default: "TechDwiKuntoro — Discover. Shop. Upgrade.",
    template: "%s · TechDwiKuntoro",
  },
  description:
    "Toko produk digital untuk desainer, developer, dan kreator Indonesia. Template, course, software, dan bundle yang dikurasi manual.",
  keywords: [
    "produk digital",
    "template",
    "course",
    "software",
    "bundle",
    "UI kit",
    "TechDwiKuntoro",
  ],
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "TechDwiKuntoro",
    title: "TechDwiKuntoro — Discover. Shop. Upgrade.",
    description:
      "Template, course, software, dan bundle yang dikurasi untuk kreator Indonesia.",
    images: ["/og.svg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "TechDwiKuntoro — Discover. Shop. Upgrade.",
    description: "Aset digital yang siap dipakai. Akses instan setelah bayar.",
    images: ["/og.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#C60108",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${poppins.variable}`}>
      <body>
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            className: "!rounded-xl !border-line !font-sans",
          }}
        />
      </body>
    </html>
  );
}
