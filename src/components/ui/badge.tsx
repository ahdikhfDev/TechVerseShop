import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
  {
    variants: {
      variant: {
        default: "border-transparent bg-brand-soft text-brand",
        dark: "border-transparent bg-ink text-white",
        outline: "border-line bg-white text-muted",
        lime: "border-transparent bg-lime text-ink",
        green: "border-transparent bg-emerald-50 text-emerald-700",
        amber: "border-transparent bg-amber-50 text-amber-700",
        red: "border-transparent bg-red-50 text-red-700",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
