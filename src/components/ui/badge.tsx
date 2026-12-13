import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "cyan" | "cream" | "gold" }) {
  const styles = {
    default: "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]",
    cyan: "border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]",
    cream: "border-[var(--accent-cream)]/30 bg-[var(--accent-cream)]/10 text-[var(--accent-cream)]",
    gold: "border-[var(--accent-gold)]/40 bg-[var(--accent-gold)]/15 text-[var(--accent-cream)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
