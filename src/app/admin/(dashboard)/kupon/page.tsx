import Link from "next/link";
import type { Metadata } from "next";
import { Pencil, Plus, Tag } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot, AdminEmpty } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Select } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate, formatLocalInput, addDays } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";
import { saveCouponAction, toggleCouponAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin kupon", robots: { index: false } };

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const editId = get("edit");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const [coupons, products, categories, editing] = await Promise.all([
    prisma.coupon.findMany({
      include: { product: { select: { title: true } }, category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({ where: { status: "published" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prisma.productCategory.findMany({ select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    editId ? prisma.coupon.findUnique({ where: { id: editId } }) : Promise.resolve(null),
  ]);

  const defaultStart = formatLocalInput(new Date());
  const defaultEnd = formatLocalInput(addDays(new Date(), 30));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Promosi"
        title="Kupon"
        description="Kupon diskon persen atau nominal, dengan batas pemakaian dan scope produk/kategori."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
        {isAdmin ? (
          <Panel title={editing ? `Edit ${editing.code}` : "Kupon baru"}>
            <form action={saveCouponAction} className="space-y-3 p-4">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
              <div>
                <Label htmlFor="code">Kode</Label>
                <Input id="code" name="code" required defaultValue={editing?.code} placeholder="LAUNCH25" className="font-mono uppercase" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="type">Tipe</Label>
                  <Select id="type" name="type" defaultValue={editing?.type ?? "percent"}>
                    <option value="percent">Persen (%)</option>
                    <option value="fixed">Nominal (Rp)</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="value">Nilai</Label>
                  <Input id="value" name="value" type="number" min={0} required defaultValue={editing?.value ?? 25} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="minSubtotal">Min. belanja</Label>
                  <Input id="minSubtotal" name="minSubtotal" type="number" min={0} defaultValue={editing?.minSubtotal ?? 100000} />
                </div>
                <div>
                  <Label htmlFor="maxUses">Maks. pakai</Label>
                  <Input id="maxUses" name="maxUses" type="number" min={0} defaultValue={editing?.maxUses ?? 500} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="startsAt">Mulai</Label>
                  <Input id="startsAt" name="startsAt" type="datetime-local" defaultValue={editing ? formatLocalInput(editing.startsAt) : defaultStart} />
                </div>
                <div>
                  <Label htmlFor="endsAt">Berakhir</Label>
                  <Input id="endsAt" name="endsAt" type="datetime-local" defaultValue={editing ? formatLocalInput(editing.endsAt) : defaultEnd} />
                </div>
              </div>
              <div>
                <Label htmlFor="scope">Scope</Label>
                <Select id="scope" name="scope" defaultValue={editing?.scope ?? "all"}>
                  <option value="all">Semua produk</option>
                  <option value="category">Kategori tertentu</option>
                  <option value="product">Produk tertentu</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="productId">Produk</Label>
                  <Select id="productId" name="productId" defaultValue={editing?.productId ?? ""}>
                    <option value="">—</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.title}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="categoryId">Kategori</Label>
                  <Select id="categoryId" name="categoryId" defaultValue={editing?.categoryId ?? ""}>
                    <option value="">—</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-[11.5px]">
                <Checkbox name="isActive" defaultChecked={editing ? editing.isActive : true} /> Aktif
              </label>
              <Button type="submit" className="w-full">
                {editing ? <Pencil /> : <Plus />} {editing ? "Simpan perubahan" : "Buat kupon"}
              </Button>
              {editing ? (
                <Link href="/admin/kupon" className="block text-center text-[10.5px] font-semibold text-muted hover:text-ink">
                  Batalkan edit
                </Link>
              ) : null}
            </form>
          </Panel>
        ) : null}

        <Panel title="Daftar kupon" className={isAdmin ? "" : "xl:col-span-2"}>
          {coupons.length === 0 ? (
            <AdminEmpty>Belum ada kupon.</AdminEmpty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[11px]">
                <thead className="bg-mist/50 text-[9px] uppercase tracking-[0.1em] text-muted">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Kode</th>
                    <th className="px-3 py-2 font-semibold">Diskon</th>
                    <th className="px-3 py-2 font-semibold">Scope</th>
                    <th className="px-3 py-2 font-semibold">Periode</th>
                    <th className="px-3 py-2 font-semibold">Pemakaian</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-4 py-2 text-right font-semibold" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {coupons.map((coupon) => (
                    <tr key={coupon.id} className="hover:bg-mist/30">
                      <td className="px-4 py-2.5">
                        <p className="flex items-center gap-1 font-mono font-bold"><Tag className="size-3 text-brand" /> {coupon.code}</p>
                        <p className="text-[9px] text-muted">dibuat {formatDate(coupon.createdAt, "d MMM yy")}</p>
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {coupon.type === "percent" ? `${coupon.value}%` : formatIDR(coupon.value)}
                        {coupon.minSubtotal ? <p className="text-[9px] font-normal text-muted">min {formatIDR(coupon.minSubtotal)}</p> : null}
                      </td>
                      <td className="px-3 py-2.5 text-muted">
                        {coupon.scope === "all" ? "Semua" : coupon.scope === "product" ? coupon.product?.title ?? "Produk" : coupon.category?.name ?? "Kategori"}
                      </td>
                      <td className="px-3 py-2.5 text-muted">
                        {formatDate(coupon.startsAt, "d MMM yy")} – {formatDate(coupon.endsAt, "d MMM yy")}
                      </td>
                      <td className="px-3 py-2.5">
                        {coupon.usedCount}/{coupon.maxUses ?? "∞"}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={coupon.isActive ? "green" : "outline"}>
                          <StatusDot status={coupon.isActive ? "active" : "expired"} /> {coupon.isActive ? "aktif" : "nonaktif"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        {isAdmin ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Link href={`/admin/kupon?edit=${coupon.id}`} className="rounded-md border border-line px-2 py-1 text-[9.5px] font-semibold hover:border-ink/30">Edit</Link>
                            <form action={toggleCouponAction}>
                              <input type="hidden" name="id" value={coupon.id} />
                              <input type="hidden" name="isActive" value={coupon.isActive ? "false" : "true"} />
                              <button type="submit" className="rounded-md border border-line px-2 py-1 text-[9.5px] font-semibold hover:border-ink/30">
                                {coupon.isActive ? "Matikan" : "Aktifkan"}
                              </button>
                            </form>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-line px-4 py-2 text-[9.5px] text-muted">
            {humanStatus("active")} kupon dipakai otomatis saat checkout. Batas pemakaian dihitung dari redemption berhasil.
          </p>
        </Panel>
      </div>
    </div>
  );
}
