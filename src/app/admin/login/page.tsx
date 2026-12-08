import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/login-form";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user && (user.role === "admin" || user.role === "support")) redirect("/admin");

  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Brand inverted />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white p-6 shadow-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Staff area</p>
          <h1 className="mt-1.5 text-[22px] font-bold tracking-tight">Masuk ke control room.</h1>
          <p className="mt-1 text-[12px] text-muted">
            Hanya admin dan support TechVerse.
          </p>
          <AdminLoginForm />
        </div>
        <p className="mt-4 text-center text-[10.5px] text-white/40">
          Akses dicatat di audit log. Jangan bagikan kredensial.
        </p>
      </div>
    </div>
  );
}
