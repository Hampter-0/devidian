import type { ComponentProps } from "react";
import { cn } from "../../../lib/cn.js";
import { Button } from "../Button.js";

interface FormatButtonProps extends ComponentProps<typeof Button> {
  label: string;
  active?: boolean;
}

// A button in the format bar; clicking it leaves the cursor where it was.
export function FormatButton({ label, active = false, className, ...props }: FormatButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      className={cn("size-7", active && "bg-obsidian-500/20 text-obsidian-300", className)}
      {...props}
    />
  );
}
