"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

function csrfToken(): string {
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("tv_csrf="))
      ?.split("=")[1] ?? ""
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Keluar"
      title="Keluar"
      className="grid size-10 place-items-center rounded-full text-muted transition hover:bg-mist hover:text-ink"
      onClick={async () => {
        const response = await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "x-csrf-token": decodeURIComponent(csrfToken()) },
        });
        if (!response.ok) {
          toast.error("Gagal keluar. Coba lagi.");
          return;
        }
        toast.success("Kamu sudah keluar.");
        router.push("/");
        router.refresh();
      }}
    >
      <LogOut className="size-[17px]" />
    </button>
  );
}
