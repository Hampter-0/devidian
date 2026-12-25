import type { ComponentProps } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";

interface CanvasButtonProps extends Omit<ComponentProps<typeof Button>, "variant" | "size"> {
  label: string;
}

// A button with only an icon, in one of the bars on the canvas.
export function CanvasButton({ label, className, ...props }: CanvasButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={cn("size-9 shrink-0 aria-pressed:bg-border/70 aria-pressed:text-text", className)}
      {...props}
    />
  );
}
