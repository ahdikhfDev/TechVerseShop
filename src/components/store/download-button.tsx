"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { apiFetch } from "@/lib/client-api";

export function DownloadButton({
  productId,
  orderNumber,
  label = "Unduh",
  variant = "default",
  size = "sm",
  className,
}: {
  productId: string;
  orderNumber?: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  async function download() {
    setLoading(true);
    try {
      const url = orderNumber ? `/api/orders/${orderNumber}/download` : "/api/library/download";
      const result = await apiFetch<{ url: string }>(url, {
        body: { productId },
      });
      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat tautan unduhan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      onClick={download}
      disabled={loading}
      variant={variant}
      size={size}
      className={className}
    >
      {loading ? <Loader2 className="animate-spin" /> : <Download />}
      {label}
    </Button>
  );
}
