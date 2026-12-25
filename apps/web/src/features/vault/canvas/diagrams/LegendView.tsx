import { hexOf, tint } from "../canvas-colors.js";
import { CanvasIconView } from "../canvas-icons.js";
import { EndMarker } from "../EndMarker.js";
import { shapePath } from "../shape-path.js";
import type { Legend, LegendItem } from "./legend.js";
import { LEGEND } from "./legend-place.js";

function Swatch({ item, id }: { item: LegendItem; id: string }) {
  const color = hexOf(item.color ?? "gray");
  if (item.icon) {
    return <CanvasIconView name={item.icon} className="size-4" />;
  }
  if (item.connector) {
    const { start, end, dashed } = item.connector;
    let dashes: string | undefined;
    if (dashed) {
      dashes = "5 4";
    }
    return (
      <svg aria-hidden className="h-4 w-9 overflow-visible">
        <defs>
          <EndMarker id={id} end="arrow" color={color} width={1.5} />
        </defs>
        <path
          d="M0 8H36"
          stroke={color}
          strokeWidth={1.5}
          strokeDasharray={dashes}
          markerStart={(start && `url(#${id})`) || undefined}
          markerEnd={(end && `url(#${id})`) || undefined}
        />
      </svg>
    );
  }
  return (
    <svg aria-hidden className="h-4 w-6 overflow-visible">
      <path
        d={shapePath(item.shape ?? "rounded", 24, 16)}
        fill={tint(item.color ?? "gray", 32)}
        stroke={color}
        strokeWidth={1.5}
      />
    </svg>
  );
}

interface LegendViewProps {
  legend: Legend;
  id: string;
  at: { x: number; y: number };
}

// What the colours, lines and pictures in a diagram stand for.
export function LegendView({ legend, id, at }: LegendViewProps) {
  return (
    <ul
      aria-label="Legend"
      className="absolute w-max rounded-lg border border-border bg-panel px-3 text-xs"
      style={{ left: at.x, top: at.y, paddingBlock: LEGEND.room }}
    >
      {legend.items.map((item, index) => (
        <li key={index} className="flex items-center gap-2" style={{ height: LEGEND.row }}>
          <span className="flex w-9 justify-center">
            <Swatch item={item} id={`${id}-legend-${String(index)}`} />
          </span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
