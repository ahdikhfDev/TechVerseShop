import type { Product, ProductPrice } from "@prisma/client";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Select, Textarea } from "@/components/ui/input";
import { saveProductAction } from "@/app/admin/actions";

type EditorProduct = Product & { prices: ProductPrice[] };

const kinds = [
  { value: "template", label: "Template" },
  { value: "preset", label: "Preset" },
  { value: "ebook", label: "E-book" },
  { value: "course", label: "Course" },
  { value: "software", label: "Software" },
  { value: "bundle", label: "Bundle" },
];

export function ProductEditor({
  product,
  categories,
  covers,
}: {
  product: EditorProduct | null;
  categories: Array<{ id: string; name: string }>;
  covers: Array<{ url: string; name: string }>;
}) {
  const price = product?.prices[0];

  return (
    <form action={saveProductAction} className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <div className="space-y-4">
        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="text-[13px] font-bold">Informasi utama</h2>
          <div className="mt-3 grid gap-3">
            <div>
              <Label htmlFor="title">Judul produk</Label>
              <Input id="title" name="title" required defaultValue={product?.title} placeholder="Nama produk yang jelas" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input id="slug" name="slug" defaultValue={product?.slug} placeholder="otomatis-dari-judul" />
                <p className="mt-1 text-[10px] text-muted">Kosongkan untuk membuat otomatis.</p>
              </div>
              <div>
                <Label htmlFor="kind">Tipe</Label>
                <Select id="kind" name="kind" defaultValue={product?.kind ?? "template"}>
                  {kinds.map((kind) => (
                    <option key={kind.value} value={kind.value}>{kind.label}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="categoryId">Kategori</Label>
              <Select id="categoryId" name="categoryId" required defaultValue={product?.categoryId ?? categories[0]?.id}>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="shortDescription">Deskripsi singkat</Label>
              <Textarea
                id="shortDescription"
                name="shortDescription"
                rows={2}
                defaultValue={product?.shortDescription}
                placeholder="Satu atau dua kalimat untuk kartu produk."
                className="min-h-16"
              />
            </div>
            <div>
              <Label htmlFor="description">Deskripsi lengkap (HTML)</Label>
              <Textarea
                id="description"
                name="description"
                rows={10}
                defaultValue={product?.description}
                placeholder="<p>Ceritakan produk…</p><h2>Yang kamu dapat</h2><ul><li>…</li></ul>"
                className="min-h-56 font-mono text-[11.5px]"
              />
              <p className="mt-1 text-[10px] text-muted">Tag yang diizinkan: p, h2, h3, ul, ol, li, strong, em, a, code.</p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="text-[13px] font-bold">Cover</h2>
          <p className="mt-0.5 text-[10.5px] text-muted">Pilih dari aset yang tersedia atau isi URL sendiri.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {covers.map((cover, index) => (
              <label key={cover.url} className="group cursor-pointer">
                <input
                  type="radio"
                  name="coverUrl"
                  value={cover.url}
                  defaultChecked={product ? product.coverUrl === cover.url : index === 0}
                  className="peer sr-only"
                />
                <span className="block overflow-hidden rounded-lg border border-line transition peer-checked:border-brand peer-checked:ring-2 peer-checked:ring-brand/30">
                  { }
                  <img src={cover.url} alt="" className="aspect-[4/3] w-full object-cover" />
                  <span className="flex items-center gap-1 px-2 py-1.5 text-[9px] font-medium text-muted">
                    {cover.name}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <div className="mt-3">
            <Label htmlFor="coverUrlCustom">URL cover kustom (opsional)</Label>
            <Input id="coverUrlCustom" name="coverUrlCustom" defaultValue={product?.coverUrl} placeholder="/covers/atau-url.svg" />
            <p className="mt-1 text-[10px] text-muted">Isi URL kustom untuk menimpa pilihan cover di atas.</p>
          </div>
        </section>
      </div>

      <div className="space-y-4">
        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="text-[13px] font-bold">Publikasi</h2>
          <div className="mt-3 space-y-3">
            <div>
              <Label htmlFor="status">Status</Label>
              <Select id="status" name="status" defaultValue={product?.status ?? "draft"}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Arsip</option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-[12px]">
              <Checkbox name="featured" defaultChecked={product?.featured} /> Tampilkan sebagai pilihan
            </label>
            <label className="flex items-center gap-2 text-[12px]">
              <Checkbox name="includedInSubscription" defaultChecked={product ? product.includedInSubscription : true} />
              Termasuk All-Access
            </label>
            <label className="flex items-center gap-2 text-[12px]">
              <Checkbox name="licenseRequired" defaultChecked={product?.licenseRequired} /> Wajib license key
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="text-[13px] font-bold">Harga & akses</h2>
          <div className="mt-3 grid gap-3">
            <div>
              <Label htmlFor="price">Harga (IDR)</Label>
              <Input id="price" name="price" type="number" min={0} required defaultValue={price?.amount ?? 0} />
            </div>
            <div>
              <Label htmlFor="compareAt">Harga coret (opsional)</Label>
              <Input id="compareAt" name="compareAt" type="number" min={0} defaultValue={price?.compareAtAmount ?? ""} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label htmlFor="version">Versi</Label>
                <Input id="version" name="version" defaultValue={product?.version ?? "1.0.0"} />
              </div>
              <div>
                <Label htmlFor="downloadLimit">Batas unduh</Label>
                <Input id="downloadLimit" name="downloadLimit" type="number" min={1} defaultValue={product?.downloadLimit ?? 5} />
              </div>
              <div>
                <Label htmlFor="maxActivations">Aktivasi</Label>
                <Input id="maxActivations" name="maxActivations" type="number" min={1} defaultValue={product?.maxActivations ?? 3} />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="text-[13px] font-bold">SEO</h2>
          <div className="mt-3 grid gap-3">
            <div>
              <Label htmlFor="seoTitle">SEO title</Label>
              <Input id="seoTitle" name="seoTitle" defaultValue={product?.seoTitle ?? ""} maxLength={80} />
            </div>
            <div>
              <Label htmlFor="seoDescription">SEO description</Label>
              <Textarea id="seoDescription" name="seoDescription" rows={3} defaultValue={product?.seoDescription ?? ""} maxLength={180} />
            </div>
          </div>
        </section>

        <div className="sticky bottom-4 rounded-xl border border-line bg-white p-3">
          <Button type="submit" className="w-full">
            <Save /> Simpan produk
          </Button>
          <p className="mt-1.5 text-center text-[9.5px] text-muted">
            Perubahan langsung terlihat di toko setelah disimpan.
          </p>
        </div>
      </div>
    </form>
  );
}
