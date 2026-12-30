import type { CanvasTextSize } from "@devidian/shared";
import { Minus, Plus } from "lucide-react";
import { CanvasButton } from "./CanvasButton.js";
import { pixelsOf, SIZES } from "./canvas-text.js";

interface SizeChoicesProps {
  size: CanvasTextSize | undefined;
  onPick: (pixels: number) => void;
}

export function SizeChoices({ size, onPick }: SizeChoicesProps) {
  const pixels = pixelsOf(size);
  return (
    <>
      <div className="mb-1 flex items-center justify-between rounded border border-border">
        <CanvasButton
          label="Smaller"
          disabled={pixels <= 6}
          onClick={() => {
            onPick(pixels - 1);
          }}
        >
          <Minus />
        </CanvasButton>
        <span className="text-xs">{pixels}px</span>
        <CanvasButton
          label="Bigger"
          disabled={pixels >= 200}
          onClick={() => {
            onPick(pixels + 1);
          }}
        >
          <Plus />
        </CanvasButton>
      </div>
      {SIZES.map((choice) => (
        <button
          key={choice.label}
          type="button"
          aria-pressed={choice.pixels === pixels}
          className="block w-36 cursor-pointer rounded px-2 py-1.5 text-left text-sm hover:bg-border/70 aria-pressed:bg-obsidian-500 aria-pressed:text-on-accent"
          onClick={() => {
            onPick(choice.pixels);
          }}
        >
          {choice.label}
        </button>
      ))}
    </>
  );
}
