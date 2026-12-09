"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  CreditCard,
  FileText,
  GalleryHorizontalEnd,
  KeyRound,
  LayoutDashboard,
  Layers,
  Mail,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/brand";
import { LogoutButton } from "@/components/store/logout-button";
import { cn } from "@/lib/cn";
import { initialOf } from "@/lib/format";

const groups = [
  {
    label: "Ringkasan",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/laporan", label: "Laporan", icon: BarChart3 },
    ],
  },
  {
    label: "Toko",
    items: [
      { href: "/admin/produk", label: "Produk", icon: Package },
      { href: "/admin/pesanan", label: "Pesanan", icon: ShoppingBag },
      { href: "/admin/refund", label: "Refund", icon: ReceiptText },
      { href: "/admin/langganan", label: "Langganan", icon: Sparkles },
      { href: "/admin/lisensi", label: "Lisensi", icon: KeyRound },
    ],
  },
  {
    label: "Pelanggan",
    items: [
      { href: "/admin/pelanggan", label: "Pelanggan", icon: Users },
      { href: "/admin/email", label: "Email", icon: Mail },
    ],
  },
  {
    label: "Konten",
    items: [
      { href: "/admin/kupon", label: "Kupon", icon: Tag },
      { href: "/admin/koleksi", label: "Koleksi", icon: Layers },
      { href: "/admin/banner", label: "Banner", icon: GalleryHorizontalEnd },
    ],
  },
  {
    label: "Sistem",
    items: [
      { href: "/admin/audit", label: "Audit log", icon: ShieldCheck },
      { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
    ],
  },
];

export function AdminSidebar({
  user,
}: {
  user: { name: string; email: string; role: string };
}) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-[236px] shrink-0 flex-col border-r border-line bg-white lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
        <LogoMark className="size-8 rounded-[10px]" />
        <div>
          <p className="font-display text-[16px] font-bold leading-none tracking-tight">TechDwiKuntoro</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">Admin</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-2.5 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted/70">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[12.5px] font-medium transition",
                        active
                          ? "bg-brand-soft font-semibold text-brand"
                          : "text-ink/65 hover:bg-mist hover:text-ink",
                      )}
                    >
                      <item.icon className={cn("size-4", active ? "text-brand" : "text-muted")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <Link
          href="/"
          className="mb-2 flex items-center justify-between rounded-lg px-2.5 py-2 text-[11.5px] font-semibold text-muted hover:bg-mist hover:text-ink"
        >
          <span className="flex items-center gap-2"><BookOpen className="size-3.5" /> Lihat toko</span>
          <ChevronRight className="size-3.5" />
        </Link>
        <div className="flex items-center gap-2 rounded-lg bg-mist/60 px-2 py-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">
            {initialOf(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-semibold">{user.name}</p>
            <p className="text-[9.5px] uppercase tracking-wider text-muted">{user.role}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileNav() {
  return (
    <details className="relative lg:hidden">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[12px] font-semibold [&::-webkit-details-marker]:hidden">
        Menu
      </summary>
      <div className="absolute left-0 top-11 z-50 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-xl">
        {groups.flatMap((group) => group.items).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-medium hover:bg-mist"
          >
            <item.icon className="size-4 text-muted" /> {item.label}
          </Link>
        ))}
      </div>
    </details>
  );
}

export function AdminBreadcrumb({ current }: { current: string }) {
  return (
    <p className="flex items-center gap-1 text-[11px] text-muted">
      <Link href="/admin" className="hover:text-ink">Admin</Link>
      <ChevronRight className="size-3" />
      <span className="text-ink">{current}</span>
    </p>
  );
}

export const adminIcons = { CreditCard, FileText, ShoppingBag };
