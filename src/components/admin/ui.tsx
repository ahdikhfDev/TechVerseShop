import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-tight md:text-[30px]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[12px] text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  href?: string;
  tone?: "default" | "brand" | "ink" | "lime";
}) {
  const tones = {
    default: "bg-white border-line text-ink",
    brand: "bg-brand border-brand text-white",
    ink: "bg-ink border-ink text-white",
    lime: "bg-lime border-lime text-ink",
  } as const;

  const content = (
    <div className={cn("rounded-xl border p-4 transition hover:-translate-y-0.5 hover:shadow-sm", tones[tone])}>
      <div className="flex items-center justify-between">
        <p className={cn("text-[10.5px] font-semibold uppercase tracking-[0.12em]", tone === "default" || tone === "lime" ? "text-muted" : "text-white/60")}>
          {label}
        </p>
        {Icon ? (
          <span className={cn("grid size-7 place-items-center rounded-lg", tone === "default" ? "bg-mist text-muted" : "bg-white/15")}>
            <Icon className="size-3.5" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-display text-[24px] font-bold leading-none tracking-tight">{value}</p>
      {hint ? <p className={cn("mt-1 text-[10.5px]", tone === "default" || tone === "lime" ? "text-muted" : "text-white/50")}>{hint}</p> : null}
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-line bg-white", className)}>
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <h2 className="text-[13px] font-bold">{title}</h2>
            {description ? <p className="text-[10.5px] text-muted">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function AdminEmpty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-10 text-center text-[12px] text-muted">{children}</div>;
}

export function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    fulfilled: "bg-emerald-500",
    pending_payment: "bg-amber-500",
    expired: "bg-zinc-400",
    cancelled: "bg-zinc-400",
    refunded: "bg-blue-500",
    partially_refunded: "bg-blue-400",
    active: "bg-emerald-500",
    revoked: "bg-red-500",
    sent: "bg-emerald-500",
    queued: "bg-amber-500",
    failed: "bg-red-500",
    requested: "bg-amber-500",
    approved: "bg-blue-500",
    rejected: "bg-red-400",
    processed: "bg-emerald-500",
  };
  return <span className={cn("inline-block size-1.5 rounded-full", colors[status] ?? "bg-zinc-400")} />;
}
