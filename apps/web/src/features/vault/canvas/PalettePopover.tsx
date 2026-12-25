import { Popover } from "radix-ui";
import { useRef, useState, type ReactNode } from "react";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { CanvasButton } from "./CanvasButton.js";

export interface PaletteChoice {
  id: string;
  label: string;
  icon: ReactNode;
  checked?: boolean;
  onPick: () => void;
  onDragStart?: () => void;
}

interface PalettePopoverProps {
  label: string;
  icon: ReactNode;
  side: "top" | "bottom";
  choices: PaletteChoice[];
}

// A grid of pictures to pick one from.
export function PalettePopover({ label, icon, side, choices }: PalettePopoverProps) {
  const [open, setOpen] = useState(false);
  const picked = useRef(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <CanvasButton label={label}>{icon}</CanvasButton>
      </Popover.Trigger>
      <PopoverPanel
        aria-label={label}
        side={side}
        align="center"
        onCloseAutoFocus={(event) => {
          // What was picked can be typed in at once, so the focus stays there.
          if (picked.current) {
            event.preventDefault();
          }
          picked.current = false;
        }}
        className="grid w-56 grid-cols-5 gap-1 p-2"
      >
        {choices.map((choice) => (
          <CanvasButton
            key={choice.id}
            label={choice.label}
            aria-pressed={choice.checked}
            draggable={choice.onDragStart !== undefined}
            className="w-full"
            onDragStart={choice.onDragStart}
            onDragEnd={() => {
              setOpen(false);
            }}
            onClick={() => {
              picked.current = true;
              setOpen(false);
              choice.onPick();
            }}
          >
            {choice.icon}
          </CanvasButton>
        ))}
      </PopoverPanel>
    </Popover.Root>
  );
}
