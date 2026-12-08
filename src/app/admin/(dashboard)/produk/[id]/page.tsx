import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, FileArchive, Upload } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { ProductEditor } from "@/components/admin/product-editor";
import { FileUpload } from "@/components/admin/file-upload";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { humanStatus } from "@/lib/format";
import { formatDateTime } from "@/lib/date";
import { categoriesForAdmin, coverOptions } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit produk", robots: { index: false } };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [product, categories, covers] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        prices: { where: { currency: "IDR", isActive: true }, take: 1 },
        releases: {
          orderBy: { createdAt: "desc" },
          include: { files: { orderBy: { sortOrder: "asc" } } },
        },
      },
    }),
    categoriesForAdmin(),
    coverOptions(),
  ]);

  if (!product) {
    return (
      <div>
        <AdminPageHeader eyebrow="Katalog" title="Produk tidak ditemukan" />
        <Link href="/admin/produk" className="text-[12px] font-semibold text-brand hover:underline">← Kembali ke daftar</Link>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Edit produk"
        title={product.title}
        description={`Dibuat ${formatDateTime(product.createdAt)} WIB · ${product.salesCount} terjual · slug /${product.slug}`}
        action={
          <div className="flex gap-2">
            {product.status === "published" ? (
              <Link
                href={`/produk/${product.slug}`}
                className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] font-semibold hover:border-ink/30"
              >
                Lihat toko <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null}
            <Badge variant={product.status === "published" ? "green" : "outline"} className="self-center">
              <StatusDot status={product.status} /> {humanStatus(product.status)}
            </Badge>
          </div>
        }
      />
      <AdminFlash ok={ok} error={error} />

      <ProductEditor product={product} categories={categories} covers={covers} />

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Rilis & file" description="File utama dipakai untuk grant unduhan default.">
          <div className="divide-y divide-line">
            {product.releases.length === 0 ? (
              <div className="px-4 py-8 text-center text-[11.5px] text-muted">
                Belum ada rilis. Upload file pertama untuk mengaktifkan unduhan.
              </div>
            ) : (
              product.releases.map((release) => (
                <div key={release.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11.5px] font-semibold">
                      v{release.version}{" "}
                      {release.isDefault ? <Badge variant="green">default</Badge> : <Badge variant="outline">lainnya</Badge>}
                    </p>
                    <span className="text-[9.5px] text-muted">{formatDateTime(release.createdAt)}</span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {release.files.map((file) => (
                      <div key={file.id} className="flex items-center gap-2 text-[10.5px] text-muted">
                        <FileArchive className="size-3.5 shrink-0" />
                        <span className="truncate">{file.label}</span>
                        <span className="ml-auto shrink-0">{file.objectKey.split("/").pop()}</span>
                        <span className="shrink-0">{(Number(file.sizeBytes) / 1024 / 1024).toFixed(1)} MB</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>

        <Panel title="Upload rilis baru" description="File baru masuk ke storage privat.">
          <div className="p-4">
            <FileUpload productId={product.id} version={product.version} />
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
              <Upload className="mt-0.5 size-3 shrink-0" />
              File yang diupload langsung menjadi default release. Grant unduhan lama tidak terpengaruh.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
