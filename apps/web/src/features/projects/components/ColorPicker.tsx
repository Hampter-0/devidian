import { PROJECT_COLORS } from "@devidian/shared";
import { Pipette } from "lucide-react";
import { useState } from "react";
import { ColorPopover } from "../../../components/ui/ColorPopover.js";
import { cn } from "../../../lib/cn.js";
import { textColorFor } from "../../../lib/text-color.js";

const SWATCH = "size-7 rounded-full ring-offset-2 ring-offset-panel transition";
const SELECTED = "ring-2 ring-text";

// Before you pick your own colour the button is a plain outlined circle with a pipette.
function customStyle(color: string, custom: boolean) {
  if (custom) {
    return { backgroundColor: color, color: textColorFor(color) };
  }
  return undefined;
}

export function ColorPicker({ defaultValue = PROJECT_COLORS[0] }: { defaultValue?: string }) {
  const [color, setColor] = useState(defaultValue ?? "#7c5cff");
  const custom = !PROJECT_COLORS.includes(color);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Colour</legend>
      <input type="hidden" name="color" value={color} />
      <div className="flex flex-wrap gap-2">
        {PROJECT_COLORS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-label={preset}
            aria-pressed={preset === color}
            onClick={() => {
              setColor(preset);
            }}
            className={cn(SWATCH, preset === color && SELECTED)}
            style={{ backgroundColor: preset }}
          />
        ))}
        <ColorPopover
          color={color}
          onChange={setColor}
          trigger={
            <button
              type="button"
              aria-label="Custom colour"
              className={cn(
                SWATCH,
                "flex items-center justify-center",
                !custom &&
                  "border border-dashed border-text-muted/60 bg-panel-raised text-text-muted hover:border-text hover:text-text",
                custom && SELECTED,
              )}
              style={customStyle(color, custom)}
            >
              <Pipette className="size-3.5" aria-hidden="true" />
            </button>
          }
        />
      </div>
    </fieldset>
  );
}
