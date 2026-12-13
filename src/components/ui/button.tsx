import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[var(--accent-gold)] text-[#0B132B] hover:bg-[#b45309] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)]",
      secondary:
        "bg-[var(--bg-muted)] text-[var(--text-primary)] hover:bg-[#4b6584] focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)]",
      outline:
        "border border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-surface)] focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)]",
      ghost:
        "bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
      danger:
        "bg-red-600/90 text-white hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-400",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-md",
      md: "h-10 px-4 text-sm rounded-lg",
      lg: "h-12 px-6 text-base rounded-lg",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
