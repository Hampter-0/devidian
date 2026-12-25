import { Popover } from "radix-ui";
import type { ReactNode, SyntheticEvent } from "react";
import { PopoverPanel } from "../../../../components/ui/PopoverPanel.js";

interface PinPopoverProps {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // What it hangs on.
  pin: ReactNode;
  children: ReactNode;
}

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

// Clicking next to it doesn't throw away what is being written.
function keepWriting(event: Event) {
  const { currentTarget } = event;
  if (!(currentTarget instanceof Element)) {
    return;
  }
  const fields = [...currentTarget.querySelectorAll("[contenteditable=true]")];
  if (fields.some(({ textContent }) => textContent.trim() !== "")) {
    event.preventDefault();
  }
}

export function PinPopover({ label, open, onOpenChange, pin, children }: PinPopoverProps) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{pin}</Popover.Trigger>
      <PopoverPanel
        aria-label={label}
        side="right"
        align="start"
        // The pin moves along with the canvas.
        updatePositionStrategy="always"
        className="w-80 max-w-[calc(100vw-1rem)] p-3"
        onInteractOutside={keepWriting}
        // Keys and clicks in here aren't meant for the canvas around the pin.
        onKeyDown={stop}
        onPointerDown={stop}
        onDoubleClick={stop}
        onContextMenu={stop}
        onCopy={stop}
        onCut={stop}
        onPaste={stop}
        onDrop={stop}
      >
        {children}
      </PopoverPanel>
    </Popover.Root>
  );
}
