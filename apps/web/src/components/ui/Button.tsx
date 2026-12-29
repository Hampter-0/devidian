import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

const variants = {
  primary:
    "border border-white/10 bg-obsidian-500 text-on-accent shadow-sm shadow-obsidian-900/40 hover:bg-obsidian-500/90 active:bg-obsidian-700",
  secondary:
    "border border-border bg-panel-raised text-text hover:border-text-muted/30 hover:bg-border/70",
  ghost: "text-text-muted hover:bg-panel-raised hover:text-text",
  danger: "bg-danger text-white hover:bg-danger/85",
};

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-base",
  icon: "size-9",
};

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
