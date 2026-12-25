import type { CanvasColor } from "@devidian/shared";
import { Ban } from "lucide-react";
import { ColorPopover } from "../../../components/ui/ColorPopover.js";
import { hexOf, SWATCHES } from "./canvas-colors.js";

const SWATCH =
  "grid size-6 cursor-pointer place-items-center rounded border border-white/25 outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-obsidian-500 focus-visible:outline-2";
const RAINBOW = "conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #d946ef, #ef4444)";

interface ColorSwatchesProps {
  label: string;
  // Null for none at all.
  color: CanvasColor | null;
  onPick: (color: CanvasColor) => void;
  onNone?: () => void;
}

export function ColorSwatches({ label, color, onPick, onNone }: ColorSwatchesProps) {
  const own = color?.startsWith("#") ?? false;
  return (
    <div role="group" aria-label={label} className="grid grid-cols-6 gap-1.5 p-1">
      {SWATCHES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-label={choice}
          title={choice}
          aria-pressed={choice === color}
          className={SWATCH}
          style={{ backgroundColor: hexOf(choice) }}
          onClick={() => {
            onPick(choice);
          }}
        />
      ))}
      <ColorPopover
        color={hexOf(color ?? "purple")}
        onChange={onPick}
        trigger={
          <button
            type="button"
            aria-label="Other colour"
            title="Other colour"
            aria-pressed={own}
            className={SWATCH}
            style={{ backgroundImage: RAINBOW }}
          />
        }
      />
      {onNone && (
        <button
          type="button"
          aria-label="none"
          title="none"
          aria-pressed={color === null}
          className={SWATCH}
          onClick={onNone}
        >
          <Ban className="size-4 text-text-muted" />
        </button>
      )}
    </div>
  );
}
