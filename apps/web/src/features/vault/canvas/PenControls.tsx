import { CANVAS_WIDTHS, type CanvasWidth } from "@devidian/shared";
import { Highlighter, Pen } from "lucide-react";
import type { Brush } from "./brushes.js";
import { CanvasButton } from "./CanvasButton.js";
import { LINE_WIDTHS } from "./canvas-text.js";

interface PenControlsProps {
  pen: { brush: Brush; lineWidth: CanvasWidth };
  onChange: (changes: { brush?: Brush; lineWidth?: CanvasWidth }) => void;
}

const BRUSHES = [
  { brush: "pen", label: "Pen", icon: <Pen /> },
  { brush: "marker", label: "Marker", icon: <Highlighter /> },
] as const;

export function PenControls({ pen, onChange }: PenControlsProps) {
  return (
    <>
      <div role="group" aria-label="Brush" className="flex">
        {BRUSHES.map(({ brush, label, icon }) => (
          <CanvasButton
            key={brush}
            label={label}
            aria-pressed={brush === pen.brush}
            onClick={() => {
              onChange({ brush });
            }}
          >
            {icon}
          </CanvasButton>
        ))}
      </div>
      <div role="group" aria-label="Thickness" className="flex">
        {CANVAS_WIDTHS.map((lineWidth) => {
          const size = 4 + LINE_WIDTHS[lineWidth] * 2;
          return (
            <CanvasButton
              key={lineWidth}
              label={lineWidth.toUpperCase()}
              aria-pressed={lineWidth === pen.lineWidth}
              onClick={() => {
                onChange({ lineWidth });
              }}
            >
              <span className="rounded-full bg-current" style={{ width: size, height: size }} />
            </CanvasButton>
          );
        })}
      </div>
    </>
  );
}
