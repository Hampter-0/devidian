import { EndMarker } from "../EndMarker.js";
import type { DrawnLine } from "./moves.js";
import { lineColor } from "./part-looks.js";

const WIDTH = 1.5;

export function LineView({ line, id }: { line: DrawnLine; id: string }) {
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
    </g>
  );
}
