import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Headphones,
  KeyRound,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/store/logout-button";
import type { AuthUser } from "@/lib/auth/session";
import { initialOf } from "@/lib/format";

interface HeaderProps {
  user: AuthUser | null;
  cartCount: number;
  categories: Array<{ slug: string; name: string; icon: string | null }>;
}

const mainLinks = [
  { href: "/produk", label: "Katalog" },
  { href: "/all-access", label: "All-Access", icon: Sparkles },
  { href: "/lisensi", label: "Cek Lisensi" },
  { href: "/library", label: "Library" },
];

export function Header({ user, cartCount, categories }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/92 backdrop-blur-xl print:hidden">
      <div className="bg-ink text-white">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px] font-medium">
          <p className="flex min-w-0 items-center gap-2">
            <span className="hidden rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-flex">
              Promo
            </span>
            <span className="truncate text-white/80">
              Pakai kode <strong className="text-white">LAUNCH25</strong> — hemat 25% untuk pembelian
              pertamamu.
            </span>
          </p>
          <div className="hidden items-center gap-5 text-white/60 md:flex">
            <Link href="/bantuan" className="hover:text-white">
              Bantuan
            </Link>
            <Link href="/akun" className="hover:text-white">
              Lacak pesanan
            </Link>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-emerald-400" /> Indonesia · IDR
            </span>
          </div>
        </div>
      </div>

      <div className="container-page flex h-[74px] items-center gap-4 lg:gap-7">
        <Brand className="shrink-0" />

        <form action="/produk" className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            type="search"
            placeholder="Cari template, course, software…"
            className="h-11 w-full rounded-full border border-line bg-mist/70 pl-11 pr-28 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand/40 focus:bg-white focus:ring-4 focus:ring-brand/10"
            aria-label="Cari produk"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 flex h-8 -translate-y-1/2 items-center gap-1 rounded-full bg-ink px-3.5 text-[12px] font-semibold text-white hover:bg-brand"
          >
            Cari
          </button>
        </form>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {mainLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-semibold text-ink/70 transition hover:bg-mist hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link
            href="/keranjang"
            className="relative grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink/30"
            aria-label={`Keranjang, ${cartCount} item`}
          >
            <ShoppingBag className="size-[18px]" />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-5 text-white">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/akun"
                className="hidden items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-[13px] font-semibold hover:border-ink/30 sm:flex"
              >
                <span className="grid size-8 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                  {initialOf(user.name)}
                </span>
                {user.name.split(" ")[0]}
                <ChevronDown className="size-3.5 text-muted" />
              </Link>
              {user.role !== "customer" ? (
                <Button asChild variant="outline" size="sm" className="hidden xl:inline-flex">
                  <Link href="/admin">Admin</Link>
                </Button>
              ) : null}
              <LogoutButton />
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/masuk">Masuk</Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/daftar">Daftar</Link>
              </Button>
              <Link
                href="/masuk"
                className="grid size-10 place-items-center rounded-full border border-line sm:hidden"
                aria-label="Masuk"
              >
                <UserRound className="size-[18px]" />
              </Link>
            </div>
          )}

          <details className="group relative lg:hidden">
            <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-line [&::-webkit-details-marker]:hidden">
              <Menu className="size-[18px]" />
            </summary>
            <div className="absolute right-0 top-12 w-64 rounded-2xl border border-line bg-white p-2 shadow-xl">
              <form action="/produk" className="relative mb-1 md:hidden">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  name="q"
                  placeholder="Cari produk…"
                  className="h-10 w-full rounded-xl border border-line bg-mist pl-9 pr-3 text-sm outline-none focus:border-brand/40"
                />
              </form>
              {[
                { href: "/produk", label: "Katalog", icon: Package },
                { href: "/all-access", label: "All-Access", icon: Sparkles },
                { href: "/lisensi", label: "Cek lisensi", icon: KeyRound },
                { href: "/library", label: "Library", icon: BookOpen },
                { href: "/bantuan", label: "Bantuan", icon: Headphones },
                { href: "/akun", label: "Akun saya", icon: UserRound },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-mist"
                >
                  <item.icon className="size-4 text-muted" />
                  {item.label}
                </Link>
              ))}
              {!user ? (
                <Link
                  href="/daftar"
                  className="mt-2 flex items-center justify-between rounded-xl bg-brand px-3 py-2.5 text-sm font-semibold text-white"
                >
                  Buat akun <ArrowRight className="size-4" />
                </Link>
              ) : null}
            </div>
          </details>
        </div>
      </div>

      <div className="border-t border-line/70">
        <div className="container-page no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-[12.5px]">
          <span className="mr-1 hidden shrink-0 items-center gap-1.5 font-semibold text-muted sm:flex">
            <ShieldCheck className="size-3.5 text-brand" /> Kurasi
          </span>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/kategori/${category.slug}`}
              className="shrink-0 rounded-full px-3 py-1.5 font-medium text-ink/65 transition hover:bg-mist hover:text-ink"
            >
              {category.name}
            </Link>
          ))}
          <Link
            href="/produk"
            className="ml-auto hidden shrink-0 items-center gap-1 font-semibold text-brand hover:underline sm:flex"
          >
            Semua produk <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
