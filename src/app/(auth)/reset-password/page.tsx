import Link from "next/link";
import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tautan reset tidak valid.</h1>
        <Alert variant="warning" className="mt-4">
          Tautan reset password tidak ditemukan atau sudah kedaluwarsa. Minta tautan baru dari
          halaman lupa password.
        </Alert>
        <Button asChild className="mt-6 w-full" size="lg">
          <Link href="/lupa-password">Minta tautan baru</Link>
        </Button>
      </div>
    );
  }
  return <ResetForm token={token} />;
}
