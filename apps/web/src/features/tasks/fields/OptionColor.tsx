import { PROJECT_COLORS } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";

// Green and red first, like the first two options start.
const COLORS = [...new Set(["#22c55e", "#ef4444", ...PROJECT_COLORS])];

interface OptionColorProps {
  color: string;
  name: string;
  onChange: (color: string) => void;
}

export function OptionColor({ color, name, onChange }: OptionColorProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Colour of ${name || "option"}`}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md"
        >
          <span
            className="flex size-5 items-center justify-center rounded-full hover:brightness-110"
            style={{ backgroundColor: color }}
          >
            <ChevronDown className="size-3.5 text-black/70" strokeWidth={2.5} />
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={4}
          className="z-[60] grid grid-cols-6 gap-1.5 rounded-lg border border-border bg-panel-raised p-2 shadow-xl shadow-black/40"
        >
          {COLORS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={preset}
              aria-pressed={preset === color}
              onClick={() => {
                onChange(preset);
                setOpen(false);
              }}
              className={cn(
                "size-6 cursor-pointer rounded-full ring-offset-2 ring-offset-panel-raised",
                preset === color && "ring-2 ring-text",
              )}
              style={{ backgroundColor: preset }}
            />
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
