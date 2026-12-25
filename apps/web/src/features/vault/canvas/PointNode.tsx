import { Handle, Position } from "@xyflow/react";
import { LOOSE } from "./canvas-lines.js";

// The loose end of a line. You take it by the end of the line itself.
export function PointNode() {
  return (
    <div className="size-px">
      <Handle
        id={LOOSE}
        type="source"
        position={Position.Top}
        isConnectable={false}
        className="invisible inset-0 size-px min-h-0 min-w-0 transform-none border-0"
      />
    </div>
  );
}
