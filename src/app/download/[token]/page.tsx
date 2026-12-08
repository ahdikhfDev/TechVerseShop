import Link from "next/link";
import { Download, FileArchive, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { peekDownloadGrant } from "@/lib/access";
import { formatDateTime } from "@/lib/date";
import { isAppError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unduh produk", robots: { index: false } };

export default async function DownloadPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  try {
    const grant = await peekDownloadGrant(token);
    const files = grant.entitlement.product.releases[0]?.files ?? [];
    const left = grant.maxDownloads - grant.downloadsUsed;

    return (
      <div className="grid min-h-dvh place-items-center bg-mist px-4 py-10">
        <div className="w-full max-w-lg">
          <div className="mb-6 flex justify-center">
            <Brand />
          </div>
          <div className="overflow-hidden rounded-[1.4rem] border border-line bg-white shadow-[0_30px_80px_-50px_rgba(16,16,16,0.4)]">
            { }
            <img
              src={grant.entitlement.product.coverUrl}
              alt=""
              className="aspect-[3/1] w-full object-cover"
            />
            <div className="p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                Unduhan aman
              </p>
              <h1 className="mt-2 text-2xl font-bold leading-tight">
                {grant.entitlement.product.title}
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Tautan ini privat dan hanya berlaku untukmu. Tersisa{" "}
                <strong className="text-ink">{left} unduhan</strong> sampai{" "}
                {formatDateTime(grant.expiresAt)} WIB.
              </p>

              <div className="mt-5 space-y-2">
                {files.length === 0 ? (
                  <Alert variant="warning">
                    File utama belum tersedia. Hubungi support dengan menyertakan tautan ini.
                  </Alert>
                ) : (
                  files.map((file) => (
                    <a
                      key={file.id}
                      href={`/api/download/${token}?file=${file.id}`}
                      className="flex items-center gap-3 rounded-xl border border-line p-3.5 transition hover:border-brand/40 hover:bg-brand-soft/30"
                    >
                      <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand">
                        <FileArchive className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold">{file.label}</span>
                        <span className="text-[11px] text-muted">
                          {(Number(file.sizeBytes) / 1024).toFixed(0)} KB · .zip
                        </span>
                      </span>
                      <Download className="size-4 text-brand" />
                    </a>
                  ))
                )}
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-mist p-3.5 text-[11.5px] leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                File disimpan di penyimpanan privat. Kalau unduhan gagal atau tautan kedaluwarsa, buka
                library untuk membuat tautan baru.
              </div>

              <div className="mt-5 flex items-center gap-2">
                <Button asChild className="flex-1">
                  <Link href="/library">Buka library</Link>
                </Button>
                <Button asChild variant="outline" className="flex-1">
                  <Link href="/bantuan">Butuh bantuan</Link>
                </Button>
              </div>
              <p className="mt-4 text-center text-[11px] text-muted">
                TechVerse · Discover. Shop. Upgrade.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    const message = isAppError(error)
      ? error.message
      : "Tautan unduhan tidak valid atau sudah kedaluwarsa.";
    const expired = isAppError(error) && error.code.startsWith("DOWNLOAD");

    return (
      <div className="grid min-h-dvh place-items-center bg-mist px-4">
        <div className="w-full max-w-md rounded-[1.4rem] border border-line bg-white p-7 text-center">
          <div className="mb-5 flex justify-center">
            <Brand />
          </div>
          <h1 className="text-xl font-bold">{expired ? "Tautan sudah tidak berlaku" : "Tautan tidak valid"}</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{message}</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button asChild>
              <Link href="/library">Buka library</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/bantuan">Hubungi support</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
