import type { ComponentProps } from "react";
import { CanvasButton } from "./CanvasButton.js";

interface ToolButtonProps extends ComponentProps<typeof CanvasButton> {
  // The key that does the same.
  shortcut: string;
}

export function ToolButton({ shortcut, label, children, ...props }: ToolButtonProps) {
  return (
    <CanvasButton label={label} title={`${label} (${shortcut})`} {...props}>
      <span className="relative grid size-full place-items-center [&_svg]:size-4.5">
        {children}
        <span
          aria-hidden
          className="absolute right-0.5 bottom-0 text-[9px] leading-none text-text-muted pointer-coarse:hidden"
        >
          {shortcut}
        </span>
      </span>
    </CanvasButton>
  );
}
