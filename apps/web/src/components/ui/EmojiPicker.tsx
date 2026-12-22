import { Popover } from "radix-ui";
import { useState, type ReactNode } from "react";
import { PopoverPanel } from "./PopoverPanel.js";
import { EmojiChoices } from "./EmojiChoices.js";

interface EmojiPickerProps {
  trigger: ReactNode;
  onPick: (emoji: string) => void;
}

// Every emoji in a popover.
export function EmojiPicker({ trigger, onPick }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <PopoverPanel
        side="top"
        align="start"
        sideOffset={6}
        collisionPadding={8}
        aria-label="Pick an emoji"
        className="z-50 w-80 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-panel-raised shadow-xl shadow-black/40"
      >
        <EmojiChoices
          onPick={(emoji) => {
            setOpen(false);
            onPick(emoji);
          }}
        />
      </PopoverPanel>
    </Popover.Root>
  );
}
