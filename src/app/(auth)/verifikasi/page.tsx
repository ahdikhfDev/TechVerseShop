import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, MailWarning } from "lucide-react";
import { verifyEmail } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ResendVerification } from "@/components/auth/resend-verification";

export const metadata: Metadata = { title: "Verifikasi email", robots: { index: false } };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const user = await getCurrentUser();

  if (token) {
    try {
      const verified = await verifyEmail(token);
      return (
        <div>
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <BadgeCheck className="size-6" />
          </span>
          <h1 className="mt-4 text-[28px] font-bold tracking-tight">Email terverifikasi.</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Terima kasih, {verified.name.split(" ")[0]}. Sekarang kamu bisa membeli All-Access dan
            mengakses semua fitur akun.
          </p>
          <Button asChild className="mt-6 w-full" size="lg">
            <Link href={user ? "/library" : "/masuk"}>Lanjut ke library</Link>
          </Button>
        </div>
      );
    } catch {
      return (
        <div>
          <span className="grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <MailWarning className="size-6" />
          </span>
          <h1 className="mt-4 text-[28px] font-bold tracking-tight">Tautan tidak berlaku.</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Tautan verifikasi mungkin sudah dipakai atau kedaluwarsa. Masuk ke akun lalu minta
            tautan baru dari halaman akun.
          </p>
          <Button asChild className="mt-6 w-full" size="lg">
            <Link href={user ? "/akun" : "/masuk"}>Buka akun</Link>
          </Button>
        </div>
      );
    }
  }

  return (
    <div>
      <h1 className="text-[28px] font-bold tracking-tight">Verifikasi email.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Verifikasi email diperlukan untuk membeli All-Access dan mengamankan akun. Buka tautan yang
        kami kirim ke inbox kamu.
      </p>
      {user ? (
        <>
          {user.emailVerifiedAt ? (
            <Alert variant="success" className="mt-5" title="Email sudah terverifikasi">
              Akun {user.email} siap dipakai.
            </Alert>
          ) : (
            <div className="mt-5 space-y-4">
              <Alert variant="warning">
                Email {user.email} belum terverifikasi. Kirim ulang tautan verifikasi.
              </Alert>
              <ResendVerification />
            </div>
          )}
          <Button asChild className="mt-6 w-full" size="lg">
            <Link href="/akun">Kembali ke akun</Link>
          </Button>
        </>
      ) : (
        <div className="mt-6 space-y-3">
          <Button asChild className="w-full" size="lg">
            <Link href="/masuk">Masuk</Link>
          </Button>
          <Button asChild variant="outline" className="w-full" size="lg">
            <Link href="/daftar">Buat akun</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
