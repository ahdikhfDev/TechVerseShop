import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-[11px] bg-brand text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]",
        className,
      )}
      aria-hidden
    >
      <Zap className="size-[18px] fill-current" strokeWidth={2.4} />
    </span>
  );
}

export function Brand({
  className,
  inverted = false,
  compact = false,
}: {
  className?: string;
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn("group flex items-center gap-2.5", className)}
      aria-label="TechDwiKuntoro"
    >
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[21px] font-bold tracking-[-0.045em]",
            inverted ? "text-white" : "text-ink",
          )}
        >
          TechDwiKuntoro
        </span>
        {compact ? null : (
          <span
            className={cn(
              "mt-1 text-[9px] font-semibold uppercase tracking-[0.22em]",
              inverted ? "text-white/55" : "text-muted",
            )}
          >
            Discover. Shop. Upgrade.
          </span>
        )}
      </span>
    </Link>
  );
}
