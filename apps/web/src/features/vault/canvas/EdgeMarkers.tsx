import { CANVAS_COLORS, type CanvasEnd } from "@devidian/shared";
import type { ReactNode } from "react";
import { HEX } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";

const FOOT = "M8 10L20 3M8 10L20 17M8 10H20";
const BAR = "M13 4V16";
const RING = <circle cx={4.5} cy={10} r={3.5} fill="#1c1c1c" />;

// Drawn to end at the right, where the line meets the node.
const DRAWN: Record<Exclude<CanvasEnd, "none">, ReactNode> = {
  arrow: <path d="M10 4.5L19 10L10 15.5" fill="none" strokeLinejoin="round" />,
  one: <path d={BAR} />,
  many: <path d={FOOT} fill="none" />,
  "zero-one": (
    <>
      <path d={BAR} />
      {RING}
    </>
  ),
  "zero-many": (
    <>
      <path d={FOOT} fill="none" />
      {RING}
    </>
  ),
};

export function EdgeMarkers() {
  const { markers } = useCanvasContext();
  return (
    <svg aria-hidden className="absolute size-0">
      <defs>
        {CANVAS_COLORS.flatMap((color) =>
          Object.entries(DRAWN).map(([end, shape]) => (
            <marker
              key={`${end}-${color}`}
              id={`${markers}-${end}-${color}`}
              viewBox="0 0 20 20"
              refX={20}
              refY={10}
              markerWidth={20}
              markerHeight={20}
              markerUnits="userSpaceOnUse"
              orient="auto-start-reverse"
            >
              <g stroke={HEX[color]} strokeWidth={1.5} strokeLinecap="round">
                {shape}
              </g>
            </marker>
          )),
        )}
      </defs>
    </svg>
  );
}
