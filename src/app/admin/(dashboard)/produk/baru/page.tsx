import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/product-editor";
import { categoriesForAdmin, coverOptions } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Produk baru", robots: { index: false } };

export default async function NewProductPage() {
  const [categories, covers] = await Promise.all([categoriesForAdmin(), coverOptions()]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Katalog"
        title="Produk baru"
        description="Simpan sebagai draft dulu, upload file, lalu publish setelah semuanya siap."
      />
      <ProductEditor product={null} categories={categories} covers={covers} />
    </div>
  );
}
