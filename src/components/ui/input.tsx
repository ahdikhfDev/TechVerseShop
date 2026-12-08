import * as React from "react";
import { cn } from "@/lib/cn";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-11 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink shadow-[0_1px_0_rgba(16,16,16,0.02)] outline-none transition placeholder:text-muted/60 focus:border-brand/50 focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-28 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-brand/50 focus:ring-4 focus:ring-brand/10 disabled:opacity-60",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-11 w-full appearance-none rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10 disabled:opacity-60",
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn("mb-1.5 block text-[13px] font-semibold text-ink", className)}
    {...props}
  />
));
Label.displayName = "Label";

export function FieldHint({ children, error }: { children: React.ReactNode; error?: string }) {
  return (
    <p className={cn("mt-1.5 text-xs", error ? "font-medium text-brand" : "text-muted")}>
      {error ?? children}
    </p>
  );
}

export function Checkbox({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "size-4 rounded border-line accent-[#c60108] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
        className,
      )}
      {...props}
    />
  );
}
