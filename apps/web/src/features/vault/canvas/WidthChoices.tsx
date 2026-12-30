import { CANVAS_WIDTHS, type CanvasWidth } from "@devidian/shared";
import { LINE_WIDTHS } from "./canvas-text.js";

interface WidthChoicesProps {
  width: CanvasWidth;
  onPick: (width: CanvasWidth) => void;
}

export function WidthChoices({ width, onPick }: WidthChoicesProps) {
  return (
    <div role="group" aria-label="Thickness">
      {CANVAS_WIDTHS.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-label={choice.toUpperCase()}
          aria-pressed={choice === width}
          className="flex h-8 w-32 cursor-pointer items-center gap-3 rounded px-2 text-xs font-semibold hover:bg-border/70 aria-pressed:bg-obsidian-500 aria-pressed:text-on-accent"
          onClick={() => {
            onPick(choice);
          }}
        >
          <span className="w-5 text-left">{choice.toUpperCase()}</span>
          <span className="flex-1 rounded bg-current" style={{ height: LINE_WIDTHS[choice] }} />
        </button>
      ))}
    </div>
  );
}
