import { EndMarker } from "../EndMarker.js";
import type { DrawnLine } from "./moves.js";
import { lineColor } from "./part-looks.js";

const WIDTH = 1.5;

interface LineViewProps {
  line: DrawnLine;
  id: string;
  chosen?: boolean;
  // Whether a click selects it.
  pickable?: boolean;
}

export function LineView({ line, id, chosen, pickable }: LineViewProps) {
  const color = lineColor(line.color);
  const markerOf = (side: "start" | "end") => {
    if (line[side] === "none") {
      return undefined;
    }
    return `url(#${id}-${side})`;
  };
  let dashes: string | undefined;
  if (line.dashed) {
    dashes = "6 5";
  }
  let opacity = 1;
  if (line.faint) {
    opacity = 0.35;
  }
  return (
    <g>
      <defs>
        <EndMarker id={`${id}-start`} end={line.start} color={color} width={WIDTH} />
        <EndMarker id={`${id}-end`} end={line.end} color={color} width={WIDTH} />
      </defs>
      {chosen && (
        <path
          d={line.path}
          fill="none"
          strokeWidth={WIDTH + 5}
          strokeLinecap="round"
          className="stroke-obsidian-500/60"
        />
      )}
      <path
        d={line.path}
        fill="none"
        stroke={color}
        strokeWidth={WIDTH}
        strokeDasharray={dashes}
        opacity={opacity}
        markerStart={markerOf("start")}
        markerEnd={markerOf("end")}
      />
      {pickable && (
        <path
          data-line={line.id}
          d={line.path}
          fill="none"
          stroke="transparent"
          strokeWidth={14}
          className="[pointer-events:stroke] cursor-pointer"
        />
      )}
    </g>
  );
}
