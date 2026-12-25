import type { CanvasEdge } from "@devidian/shared";

const PATHS: Record<CanvasEdge["route"], string> = {
  steps: "M3 15V9.5H17V4",
  straight: "M3 16L17 4",
  curve: "M3 16C3 6 9 4 17 4",
};

export function RoutePreview({ route }: { route: CanvasEdge["route"] }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5">
      <path d={PATHS[route]} fill="none" className="stroke-current stroke-[1.5]" />
    </svg>
  );
}
