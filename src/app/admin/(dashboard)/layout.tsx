import { AdminSidebar, AdminMobileNav } from "@/components/admin/sidebar";
import { requireStaff } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();

  return (
    <div className="flex min-h-dvh bg-mist/40">
      <AdminSidebar user={{ name: user.name, email: user.email, role: user.role }} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/95 px-4 backdrop-blur md:px-7">
          <div className="flex items-center gap-3">
            <AdminMobileNav />
            <div className="hidden sm:block">
              <p className="text-[12.5px] font-semibold">Control room</p>
              <p className="text-[10px] text-muted">Data real-time dari database toko</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="hidden sm:inline-flex">
              {process.env.NODE_ENV === "production" ? "Production" : "Development"}
            </Badge>
            <Link
              href="/"
              className="rounded-full border border-line bg-white px-3 py-1.5 text-[11.5px] font-semibold text-muted hover:text-ink"
            >
              Lihat toko
            </Link>
          </div>
        </header>
        <div className="p-4 md:p-7">{children}</div>
      </div>
    </div>
  );
}
