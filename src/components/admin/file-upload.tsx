"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CloudUpload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function csrfToken() {
  return decodeURIComponent(
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("tv_csrf="))
      ?.split("=")[1] ?? "",
  );
}

export function FileUpload({ productId, version }: { productId: string; version: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [label, setLabel] = useState("");
  const [fileVersion, setFileVersion] = useState(version);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("Pilih file terlebih dahulu.");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 500MB.");
      return;
    }
    setLoading(true);
    const form = new FormData();
    form.set("productId", productId);
    form.set("file", file);
    form.set("label", label || file.name);
    form.set("version", fileVersion);
    form.set("isDefault", "true");
    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-csrf-token": csrfToken() },
        body: form,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message ?? "Upload gagal.");
      toast.success("File produk tersimpan.");
      setFile(null);
      setLabel("");
      formRef.current?.reset();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-3">
      <div>
        <Label htmlFor="product-file">File produk</Label>
        <input
          id="product-file"
          type="file"
          accept=".zip,.pdf,.png,.jpg,.jpeg,.webp,.svg,.mp4,.txt,.md"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full rounded-xl border border-dashed border-line bg-mist/40 px-3 py-3 text-[12px] file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-white"
        />
        <p className="mt-1 text-[10px] text-muted">
          Maks. 500MB. Disimpan di storage privat, tidak bisa diakses tanpa grant.
          {file ? ` Dipilih: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)` : ""}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label htmlFor="file-label">Label file</Label>
          <Input
            id="file-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Contoh: Source code + docs"
          />
        </div>
        <div>
          <Label htmlFor="file-version">Versi rilis</Label>
          <Input
            id="file-version"
            value={fileVersion}
            onChange={(event) => setFileVersion(event.target.value)}
            placeholder="1.0.0"
          />
        </div>
      </div>
      <Button type="submit" size="sm" variant="ink" disabled={loading || !file}>
        {loading ? <Loader2 className="animate-spin" /> : <CloudUpload />} Upload file
      </Button>
    </form>
  );
}
