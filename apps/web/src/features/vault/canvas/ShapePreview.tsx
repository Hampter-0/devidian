import type { CanvasShape } from "@devidian/shared";
import { shapePath } from "./shape-path.js";

export function ShapePreview({ shape }: { shape: CanvasShape }) {
  let width = 22;
  if (shape === "circle" || shape === "cylinder") {
    width = 16;
  }
  return (
    <svg aria-hidden viewBox="-1 -1 24 18" className="h-4.5 w-6">
      <path
        d={shapePath(shape, width, 16)}
        transform={`translate(${String((22 - width) / 2)} 0)`}
        className="fill-none stroke-current stroke-[1.5]"
      />
    </svg>
  );
}
