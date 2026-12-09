import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "h-11 w-full rounded-lg border border-border bg-panel-raised px-3.5 text-sm text-text transition-colors placeholder:text-text-muted/70 hover:border-text-muted/40 focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
