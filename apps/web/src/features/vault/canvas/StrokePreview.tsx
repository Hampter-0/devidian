import type { CanvasWidth } from "@devidian/shared";
import { LINE_WIDTHS } from "./canvas-text.js";

interface StrokePreviewProps {
  width?: CanvasWidth;
  dashed?: boolean;
}

export function StrokePreview({ width = "m", dashed = false }: StrokePreviewProps) {
  let dashes: string | undefined;
  if (dashed) {
    dashes = "4 3";
  }
  return (
    <svg aria-hidden viewBox="0 0 20 16" className="h-4 w-5">
      <path
        d="M1 8H19"
        className="stroke-current"
        strokeWidth={LINE_WIDTHS[width]}
        strokeDasharray={dashes}
      />
    </svg>
  );
}
