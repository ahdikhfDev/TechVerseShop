import Link from "next/link";
import type { Metadata } from "next";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminPageHeader, Panel, StatusDot } from "@/components/admin/ui";
import { AdminFlash } from "@/components/admin/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/input";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { saveBannerAction, deleteBannerAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin banner", robots: { index: false } };

export default async function AdminBannersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "";
  const editId = get("edit");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const [banners, editing] = await Promise.all([
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    editId ? prisma.banner.findUnique({ where: { id: editId } }) : Promise.resolve(null),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Konten"
        title="Banner"
        description="Banner promosi opsional. Hero beranda memakai komponen tetap; banner dipakai untuk kampanye."
      />
      <AdminFlash ok={get("ok")} error={get("error")} />

      <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
        {isAdmin ? (
          <Panel title={editing ? `Edit ${editing.title}` : "Banner baru"}>
            <form action={saveBannerAction} className="space-y-3 p-4">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
              <div>
                <Label htmlFor="title">Judul</Label>
                <Input id="title" name="title" required defaultValue={editing?.title} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="eyebrow">Eyebrow</Label>
                  <Input id="eyebrow" name="eyebrow" defaultValue={editing?.eyebrow ?? ""} placeholder="Promo" />
                </div>
                <div>
                  <Label htmlFor="backgroundColor">Warna</Label>
                  <Input id="backgroundColor" name="backgroundColor" type="color" defaultValue={editing?.backgroundColor ?? "#C60108"} className="h-11 p-1" />
                </div>
              </div>
              <div>
                <Label htmlFor="subtitle">Subtitle</Label>
                <Textarea id="subtitle" name="subtitle" rows={2} defaultValue={editing?.subtitle ?? ""} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="ctaLabel">Label CTA</Label>
                  <Input id="ctaLabel" name="ctaLabel" defaultValue={editing?.ctaLabel ?? "Lihat"} />
                </div>
                <div>
                  <Label htmlFor="ctaUrl">URL CTA</Label>
                  <Input id="ctaUrl" name="ctaUrl" defaultValue={editing?.ctaUrl ?? "/produk"} />
                </div>
              </div>
              <div>
                <Label htmlFor="imageUrl">URL gambar (opsional)</Label>
                <Input id="imageUrl" name="imageUrl" defaultValue={editing?.imageUrl ?? ""} placeholder="/covers/..." />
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
              <Button type="submit" className="w-full">
                {editing ? <Pencil /> : <Plus />} {editing ? "Simpan banner" : "Buat banner"}
              </Button>
              {editing ? (
                <Link href="/admin/banner" className="block text-center text-[10.5px] font-semibold text-muted hover:text-ink">Batalkan edit</Link>
              ) : null}
            </form>
          </Panel>
        ) : null}

        <Panel title="Daftar banner" className={isAdmin ? "" : "xl:col-span-2"}>
          <div className="divide-y divide-line">
            {banners.map((banner) => (
              <div key={banner.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg text-[10px] font-bold text-white" style={{ backgroundColor: banner.backgroundColor }}>
                    AD
                  </span>
                  <div>
                    <p className="text-[12px] font-bold">{banner.title}</p>
                    <p className="text-[9.5px] text-muted">
                      {banner.eyebrow ?? "—"} · CTA {banner.ctaLabel} → {banner.ctaUrl}
                    </p>
                    <p className="line-clamp-1 max-w-md text-[10px] text-muted">{banner.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={banner.isActive ? "green" : "outline"}>
                    <StatusDot status={banner.isActive ? "active" : "expired"} /> {banner.isActive ? "aktif" : "off"}
                  </Badge>
                  {isAdmin ? (
                    <>
                      <Link href={`/admin/banner?edit=${banner.id}`} className="rounded-md border border-line px-2 py-1 text-[9.5px] font-semibold hover:border-ink/30">Edit</Link>
                      <form action={deleteBannerAction}>
                        <input type="hidden" name="id" value={banner.id} />
                        <button type="submit" className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100" aria-label="Hapus banner">
                          <Trash2 className="size-3" />
                        </button>
                      </form>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
            {banners.length === 0 ? <div className="px-4 py-8 text-center text-[11.5px] text-muted">Belum ada banner.</div> : null}
          </div>
        </Panel>
      </div>
    </div>
  );
}
