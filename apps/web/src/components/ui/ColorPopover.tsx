import { Popover } from "radix-ui";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { hexToHsv, hsvToHex, isHex, type Hsv } from "../../lib/color.js";
import { Input } from "./Input.js";
import { SaturationArea } from "./SaturationArea.js";

interface ColorPopoverProps {
  color: string;
  onChange: (color: string) => void;
  trigger: ReactNode;
}

const HUE_TRACK = "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";

export function ColorPopover({ color, onChange, trigger }: ColorPopoverProps) {
  // Kept separately so the hue survives dragging to black or grey, where hex loses it.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(color));
  const [draft, setDraft] = useState(color);

  function update(next: Hsv) {
    const hex = hsvToHex(next);
    setHsv(next);
    setDraft(hex);
    onChange(hex);
  }

  function handleHue(event: ChangeEvent<HTMLInputElement>) {
    update({ ...hsv, hue: Number(event.target.value) });
  }

  function handleHex(event: ChangeEvent<HTMLInputElement>) {
    let typed = event.target.value.trim();
    if (!typed.startsWith("#")) {
      typed = `#${typed}`;
    }
    setDraft(typed);
    if (isHex(typed)) {
      setHsv(hexToHsv(typed));
      onChange(typed.toLowerCase());
    }
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={8}
          className="z-50 w-56 space-y-3 rounded-xl border border-border bg-panel p-3 shadow-xl shadow-black/40"
        >
          <SaturationArea hsv={hsv} onChange={update} />
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(hsv.hue)}
            onChange={handleHue}
            aria-label="Hue"
            className="hue-slider h-3 w-full cursor-pointer appearance-none rounded-full"
            style={{ backgroundImage: HUE_TRACK }}
          />
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-9 shrink-0 rounded-lg border border-border"
              style={{ backgroundColor: color }}
            />
            <Input
              aria-label="Hex colour"
              value={draft}
              onChange={handleHex}
              maxLength={7}
              spellCheck={false}
              className="font-mono uppercase"
            />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
