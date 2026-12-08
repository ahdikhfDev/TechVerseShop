"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { apiFetch } from "@/lib/client-api";

export function SubscribeButton({
  planId,
  authenticated,
  verified,
  label = "Mulai All-Access",
  variant = "default",
  size = "lg",
  className,
}: {
  planId: string;
  authenticated: boolean;
  verified: boolean;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `sub-${Date.now()}`,
  );

  if (!authenticated) {
    return (
      <Button asChild size={size} variant={variant} className={className}>
        <Link href="/masuk?next=/all-access">
          Masuk untuk berlangganan <ArrowRight />
        </Link>
      </Button>
    );
  }

  if (!verified) {
    return (
      <Button asChild size={size} variant={variant} className={className}>
        <Link href="/verifikasi">Verifikasi email dulu</Link>
      </Button>
    );
  }

  async function subscribe() {
    setLoading(true);
    try {
      const result = await apiFetch<{ orderNumber: string; paymentUrl: string | null }>(
        "/api/checkout/subscription",
        {
          body: { planId, acceptTerms: true, idempotencyKey },
        },
      );
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      router.push(`/order/${result.orderNumber}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memulai langganan.");
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={subscribe}
      disabled={loading}
    >
      {loading ? <Loader2 className="animate-spin" /> : null}
      {label}
    </Button>
  );
}
