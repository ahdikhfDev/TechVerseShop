"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Circle } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client-api";
import { cn } from "@/lib/cn";

export function LessonCompleteToggle({
  lessonId,
  completed,
  className,
  label = true,
}: {
  lessonId: string;
  completed: boolean;
  className?: string;
  label?: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    const next = !done;
    try {
      await apiFetch("/api/lesson-progress", { body: { lessonId, completed: next } });
      setDone(next);
      toast.success(next ? "Lesson ditandai selesai." : "Tanda selesai dihapus.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan progres.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition",
        done
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-line bg-white text-muted hover:border-ink/30 hover:text-ink",
        className,
      )}
    >
      {loading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : done ? (
        <Check className="size-3.5" />
      ) : (
        <Circle className="size-3.5" />
      )}
      {label ? (done ? "Selesai" : "Tandai selesai") : null}
    </button>
  );
}
