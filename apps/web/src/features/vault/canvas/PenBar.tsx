import { BarPopover } from "./BarPopover.js";
import { ColorDot } from "./ColorDot.js";
import { ColorSwatches } from "./ColorSwatches.js";
import { PenControls } from "./PenControls.js";
import { BAR } from "./SelectionBar.js";
import type { Pen } from "./ToolLayer.js";

interface PenBarProps {
  pen: Pen;
  onChange: (pen: Pen) => void;
}

// What you draw with, before you do.
export function PenBar({ pen, onChange }: PenBarProps) {
  return (
    <div role="toolbar" aria-label="Pen" className={BAR}>
      <BarPopover label="Colour" icon={<ColorDot color={pen.color} />}>
        <ColorSwatches
          label="Colours"
          color={pen.color}
          onPick={(color) => {
            onChange({ ...pen, color });
          }}
        />
      </BarPopover>
      <PenControls
        pen={pen}
        onChange={(changes) => {
          onChange({ ...pen, ...changes });
        }}
      />
    </div>
  );
}
