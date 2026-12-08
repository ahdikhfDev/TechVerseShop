"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";

function csrfToken(): string {
  return decodeURIComponent(
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("tv_csrf="))
      ?.split("=")[1] ?? "",
  );
}

interface AddToCartButtonProps extends Omit<ButtonProps, "onClick"> {
  productId: string;
  label?: string;
  compact?: boolean;
}

export function AddToCartButton({
  productId,
  label = "Tambah ke keranjang",
  compact = false,
  className,
  variant,
  size,
  ...props
}: AddToCartButtonProps) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  async function add() {
    setState("loading");
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken(),
        },
        body: JSON.stringify({ productId }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal menambahkan ke keranjang.");
      }
      setState("done");
      toast.success("Masuk keranjang", {
        action: { label: "Lihat", onClick: () => router.push("/keranjang") },
      });
      router.refresh();
      setTimeout(() => setState("idle"), 1800);
    } catch (error) {
      setState("idle");
      toast.error(error instanceof Error ? error.message : "Gagal menambahkan.");
    }
  }

  return (
    <Button
      type="button"
      onClick={add}
      disabled={state === "loading"}
      variant={variant}
      size={size}
      className={className}
      {...props}
    >
      {state === "loading" ? (
        <Loader2 className="animate-spin" />
      ) : state === "done" ? (
        <Check />
      ) : compact ? (
        <Plus />
      ) : (
        <ShoppingBag />
      )}
      {compact ? null : state === "done" ? "Ditambahkan" : label}
    </Button>
  );
}
