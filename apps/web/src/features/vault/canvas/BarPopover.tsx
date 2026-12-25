import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { cn } from "../../../lib/cn.js";
import { CanvasButton } from "./CanvasButton.js";

interface BarPopoverProps {
  label: string;
  icon: ReactNode;
  className?: string;
  children: ReactNode;
}

// A button in the bar of what is selected, with more choices above it.
export function BarPopover({ label, icon, className, children }: BarPopoverProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <CanvasButton
          label={label}
          className="w-auto gap-1 px-2.5 text-sm data-[state=open]:bg-border/70"
        >
          {icon}
          <ChevronDown className="size-3! text-text-muted" />
        </CanvasButton>
      </Popover.Trigger>
      <PopoverPanel aria-label={label} side="top" align="center" className={cn("p-2", className)}>
        {children}
      </PopoverPanel>
    </Popover.Root>
  );
}
