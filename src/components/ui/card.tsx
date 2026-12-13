import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--border-subtle)]/60 bg-[var(--bg-surface)] p-6",
        className
      )}
      {...props}
    />
  );
}
