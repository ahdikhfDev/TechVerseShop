import Link from "next/link";
import type { Metadata } from "next";
import { Pencil, Plus } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Select, Textarea } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { collectionCoverOptions } from "@/lib/admin";
import { saveCollectionAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin koleksi", robots: { index: false } };

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const editId = get("edit");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  const covers = collectionCoverOptions();

  const [collections, products, editing] = await Promise.all([
    prisma.collection.findMany({
      include: {
        products: { include: { product: { select: { title: true } } }, orderBy: { sortOrder: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({ where: { status: "published" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    editId
      ? prisma.collection.findUnique({ where: { id: editId }, include: { products: true } })
      : Promise.resolve(null),
  ]);

  const selected = new Set(editing?.products.map((item) => item.productId) ?? []);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Konten"
        title="Koleksi"
        description="Kelompokkan produk untuk halaman kurasi dan blok editorial di beranda."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
        {isAdmin ? (
          <Panel title={editing ? `Edit ${editing.title}` : "Koleksi baru"}>
            <form action={saveCollectionAction} className="space-y-3 p-4">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
              <div>
                <Label htmlFor="title">Judul</Label>
                <Input id="title" name="title" required defaultValue={editing?.title} placeholder="Designer Starter Pack" />
              </div>
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input id="slug" name="slug" defaultValue={editing?.slug} placeholder="otomatis" />
              </div>
              <div>
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea id="description" name="description" rows={3} defaultValue={editing?.description ?? ""} />
              </div>
              <div>
                <Label htmlFor="coverUrl">Cover</Label>
                <Select id="coverUrl" name="coverUrl" defaultValue={editing?.coverUrl ?? covers[0]?.url}>
                  {covers.map((cover) => (
                    <option key={cover.url} value={cover.url}>{cover.name}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="sortOrder">Urutan</Label>
                  <Input id="sortOrder" name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} />
                </div>
                <label className="mt-6 flex items-center gap-2 text-[11.5px]">
                  <Checkbox name="isActive" defaultChecked={editing ? editing.isActive : true} /> Aktif
                </label>
              </div>
              <div>
                <Label>Produk dalam koleksi</Label>
                <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
                  {products.map((product) => (
                    <label key={product.id} className="flex items-start gap-2 rounded px-1.5 py-1 text-[10.5px] hover:bg-mist">
                      <Checkbox
                        name="productIds"
                        value={product.id}
                        defaultChecked={selected.has(product.id)}
                        className="mt-0.5 size-3.5"
                      />
                      <span>{product.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" className="w-full">
                {editing ? <Pencil /> : <Plus />} {editing ? "Simpan koleksi" : "Buat koleksi"}
              </Button>
              {editing ? (
                <Link href="/admin/koleksi" className="block text-center text-[10.5px] font-semibold text-muted hover:text-ink">Batalkan edit</Link>
              ) : null}
            </form>
          </Panel>
        ) : null}

        <Panel title="Daftar koleksi" className={isAdmin ? "" : "xl:col-span-2"}>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {collections.map((collection) => (
              <div key={collection.id} className="overflow-hidden rounded-xl border border-line">
                { }
                <img src={collection.coverUrl ?? ""} alt="" className="aspect-[16/8] w-full object-cover" />
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-bold">{collection.title}</p>
                      <p className="text-[9.5px] text-muted">/{collection.slug} · {collection.products.length} produk</p>
                    </div>
                    <Badge variant={collection.isActive ? "green" : "outline"}>
                      <StatusDot status={collection.isActive ? "active" : "expired"} /> {collection.isActive ? "aktif" : "off"}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10px] text-muted">{collection.description}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Link href={`/koleksi/${collection.slug}`} className="text-[9.5px] font-semibold text-muted hover:text-ink">Lihat →</Link>
                    {isAdmin ? (
                      <Link href={`/admin/koleksi?edit=${collection.id}`} className="ml-auto rounded-md border border-line px-2 py-1 text-[9.5px] font-semibold hover:border-ink/30">
                        Edit
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
