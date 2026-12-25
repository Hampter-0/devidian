import { useReactFlow } from "@xyflow/react";
import type { Place } from "../sketch-path.js";

interface CommentLayerProps {
  onPick: (at: Place) => void;
}

// Lies over the canvas until someone picks where their comment goes.
export function CommentLayer({ onPick }: CommentLayerProps) {
  const { screenToFlowPosition } = useReactFlow();
  return (
    <div
      data-testid="comment-layer"
      className="absolute inset-0 z-10 cursor-crosshair"
      onClick={({ clientX, clientY }) => {
        onPick(screenToFlowPosition({ x: clientX, y: clientY }));
      }}
    />
  );
}
