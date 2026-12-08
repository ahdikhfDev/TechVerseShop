import Link from "next/link";
import type { Metadata } from "next";
import { Plus, Search } from "lucide-react";
import { AdminPageHeader, Panel, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { formatIDR } from "@/lib/money";
import { humanKind } from "@/lib/format";
import { setProductStatusAction, setFeaturedAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin produk", robots: { index: false } };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const q = get("q");
  const status = get("status");
  const ok = get("ok");
  const error = get("error");
  const page = Math.max(1, Number(get("page") || 1));
  const limit = 12;

  const where = {
    ...(q
      ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: q, mode: "insensitive" as const } }] }
      : {}),
    ...(status && ["draft", "published", "archived"].includes(status)
      ? { status: status as "draft" | "published" | "archived" }
      : {}),
  };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: true,
        prices: { where: { currency: "IDR", isActive: true }, take: 1 },
        _count: { select: { entitlements: true, orderItems: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Katalog"
        title="Produk"
        description={`${total} produk · kelola metadata, harga, rilis file, dan status publikasi.`}
        action={
          <Button asChild size="sm">
            <Link href="/admin/produk/baru">
              <Plus /> Produk baru
            </Link>
          </Button>
        }
      />
      <AdminFlash ok={ok} error={error} />

      <Panel>
        <form action="/admin/produk" className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari judul atau slug…"
              className="h-9 w-full rounded-lg border border-line bg-mist/40 pl-9 pr-3 text-[12px] outline-none focus:border-brand/40 focus:bg-white"
            />
          </div>
          <select
            name="status"
            defaultValue={status || ""}
            className="h-9 rounded-lg border border-line bg-white px-2.5 text-[12px]"
            aria-label="Filter status"
          >
            <option value="">Semua status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Arsip</option>
          </select>
          <Button type="submit" size="sm" variant="ink">Filter</Button>
        </form>

        {products.length === 0 ? (
          <AdminEmpty>Tidak ada produk yang cocok.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[11.5px]">
              <thead className="bg-mist/50 text-[9.5px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Produk</th>
                  <th className="px-3 py-2.5 font-semibold">Harga</th>
                  <th className="px-3 py-2.5 font-semibold">Terjual</th>
                  <th className="px-3 py-2.5 font-semibold">Akses</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-mist/30">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        { }
                        <img src={product.coverUrl} alt="" className="h-9 w-12 rounded object-cover" />
                        <div className="min-w-0">
                          <Link href={`/admin/produk/${product.id}`} className="block max-w-[320px] truncate font-semibold hover:text-brand">
                            {product.title}
                          </Link>
                          <p className="text-[9.5px] text-muted">
                            {product.category.name} · {humanKind(product.kind)} · v{product.version}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold">{formatIDR(product.prices[0]?.amount ?? 0)}</p>
                      {product.prices[0]?.compareAtAmount ? (
                        <p className="text-[9.5px] text-muted line-through">{formatIDR(product.prices[0].compareAtAmount)}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">{product.salesCount}×</td>
                    <td className="px-3 py-2.5">
                      <p>{product._count.entitlements} entitlement</p>
                      <p className="text-[9.5px] text-muted">{product._count.orderItems} order item</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={product.status === "published" ? "green" : product.status === "draft" ? "amber" : "outline"}>
                        {product.status}
                      </Badge>
                      {product.featured ? <p className="mt-1 text-[9px] font-semibold text-brand">Pilihan</p> : null}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <form action={setFeaturedAction}>
                          <input type="hidden" name="id" value={product.id} suppressHydrationWarning />
                          <input type="hidden" name="featured" value={product.featured ? "false" : "true"} suppressHydrationWarning />
                          <input type="hidden" name="redirectTo" value="/admin/produk" suppressHydrationWarning />
                          <button type="submit" className="rounded-md border border-line px-2 py-1 text-[10px] font-semibold hover:border-ink/30">
                            {product.featured ? "Unpin" : "Pin"}
                          </button>
                        </form>
                        <form action={setProductStatusAction}>
                          <input type="hidden" name="id" value={product.id} suppressHydrationWarning />
                          <input type="hidden" name="status" value={product.status === "published" ? "draft" : "published"} suppressHydrationWarning />
                          <input type="hidden" name="redirectTo" value="/admin/produk" suppressHydrationWarning />
                          <button type="submit" className="rounded-md border border-line px-2 py-1 text-[10px] font-semibold hover:border-ink/30">
                            {product.status === "published" ? "Unpublish" : "Publish"}
                          </button>
                        </form>
                        <Link href={`/admin/produk/${product.id}`} className="rounded-md bg-ink px-2 py-1 text-[10px] font-semibold text-white hover:bg-brand">
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10.5px] text-muted">
            <span>Halaman {page} dari {totalPages}</span>
            <div className="flex gap-1.5">
              {page > 1 ? (
                <Link href={`/admin/produk?page=${page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${status}` : ""}`} className="rounded-md border border-line px-2 py-1 hover:text-ink">
                  Sebelumnya
                </Link>
              ) : null}
              {page < totalPages ? (
                <Link href={`/admin/produk?page=${page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${status}` : ""}`} className="rounded-md border border-line px-2 py-1 hover:text-ink">
                  Berikutnya
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
