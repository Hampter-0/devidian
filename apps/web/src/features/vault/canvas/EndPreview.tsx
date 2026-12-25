import type { CanvasEnd } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { END_MARKS } from "./end-marks.js";

interface EndPreviewProps {
  end: CanvasEnd;
  side: "start" | "end";
}

export function EndPreview({ end, side }: EndPreviewProps) {
  return (
    <svg
      aria-hidden
      viewBox="-8 0 30 20"
      className={cn(
        "h-4 w-6 fill-none stroke-current stroke-[1.75]",
        side === "start" && "-scale-x-100",
      )}
    >
      <path d="M-8 10H20" />
      {end !== "none" && END_MARKS[end]}
    </svg>
  );
}
