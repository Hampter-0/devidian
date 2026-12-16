import { PROJECT_COLORS } from "@devidian/shared";
import { Pipette } from "lucide-react";
import { ColorPopover } from "../../../components/ui/ColorPopover.js";
import { cn } from "../../../lib/cn.js";

const SWATCH = "size-6 cursor-pointer rounded-md ring-offset-2 ring-offset-panel-raised";
const SELECTED = "ring-2 ring-text";

// Before you pick your own colour the last button is an outlined square with a pipette.
function customStyle(color: string, custom: boolean) {
  if (custom) {
    return { backgroundColor: color };
  }
  return undefined;
}

interface LabelColorsProps {
  color: string;
  onPick: (color: string) => void;
  // Fires while dragging in the colour field.
  onDrag: (color: string) => void;
}

export function LabelColors({ color, onPick, onDrag }: LabelColorsProps) {
  const custom = !PROJECT_COLORS.includes(color);
  return (
    <div className="flex flex-wrap gap-1.5">
      {PROJECT_COLORS.map((preset) => (
        <button
          key={preset}
          type="button"
          aria-label={preset}
          aria-pressed={preset === color}
          onClick={() => {
            onPick(preset);
          }}
          className={cn(SWATCH, preset === color && SELECTED)}
          style={{ backgroundColor: preset }}
        />
      ))}
      <ColorPopover
        color={color}
        onChange={onDrag}
        trigger={
          <button
            type="button"
            aria-label="Custom colour"
            className={cn(
              SWATCH,
              "flex items-center justify-center",
              !custom &&
                "border border-dashed border-text-muted/60 text-text-muted hover:border-text hover:text-text",
              custom && cn(SELECTED, "text-white"),
            )}
            style={customStyle(color, custom)}
          >
            <Pipette className="size-3.5 drop-shadow" aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
}
