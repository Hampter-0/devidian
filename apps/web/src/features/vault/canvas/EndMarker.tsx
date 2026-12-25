import type { CanvasEnd } from "@devidian/shared";
import { END_MARKS } from "./end-marks.js";

interface EndMarkerProps {
  id: string;
  end: CanvasEnd;
  color: string;
  width: number;
}

export function EndMarker({ id, end, color, width }: EndMarkerProps) {
  if (end === "none") {
    return null;
  }
  const size = 18 + width * 2;
  return (
    <marker
      id={id}
      viewBox="0 0 20 20"
      refX={20}
      refY={10}
      markerWidth={size}
      markerHeight={size}
      markerUnits="userSpaceOnUse"
      orient="auto-start-reverse"
    >
      <g stroke={color} strokeWidth={(width * 20) / size} strokeLinecap="round">
        {END_MARKS[end]}
      </g>
    </marker>
  );
}
