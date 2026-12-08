"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function PaymentCountdown({ expiresAt }: { expiresAt: string }) {
  const [left, setLeft] = useState(() => Math.max(0, new Date(expiresAt).getTime() - Date.now()));

  useEffect(() => {
    const timer = setInterval(() => {
      setLeft(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const totalSeconds = Math.floor(left / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const label =
    left <= 0
      ? "Waktu habis"
      : hours > 0
        ? `${hours}j ${String(minutes).padStart(2, "0")}m`
        : `${minutes}:${String(seconds).padStart(2, "0")}`;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[12px] font-bold text-amber-800" suppressHydrationWarning>
      <Clock className="size-3.5" /> {label}
    </span>
  );
}
