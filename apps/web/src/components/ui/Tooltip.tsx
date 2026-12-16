import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

// Other props go to the trigger, so a tooltip can sit inside another trigger such as a menu's.
interface TooltipProps extends Omit<ComponentProps<"button">, "content"> {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
}

// Needs a TooltipProvider higher up; the root route renders one.
export function Tooltip({ content, children, side = "top", ...props }: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild {...props}>
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className="z-50 rounded-md border border-border bg-panel-raised px-2 py-1 text-xs text-text shadow-lg shadow-black/30"
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
