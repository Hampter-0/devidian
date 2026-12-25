import { Handle, Position } from "@xyflow/react";
import { cn } from "../../../lib/cn.js";
import { useCanvasContext } from "./canvas-context.js";

// A line ends at the edge of the handle, so that is a single point with the dot drawn around it.
const DOT =
  "size-px min-h-0 min-w-0 border-0 bg-transparent opacity-0 transition-opacity group-hover/node:opacity-100 after:absolute after:-inset-1.5 after:rounded-full after:border-2 after:border-obsidian-500 after:bg-bg pointer-coarse:after:-inset-2";
const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];

interface NodeHandlesProps {
  sides?: Position[];
  // For a side of a part of the node, such as a column.
  prefix?: string;
}

// The places where lines start and end. They stay there for a reader too, but don't show.
export function NodeHandles({ sides = SIDES, prefix = "" }: NodeHandlesProps) {
  const { editable, several } = useCanvasContext();
  return sides.map((side) => (
    <Handle
      key={side}
      id={`${prefix}${side}`}
      type="source"
      position={side}
      isConnectable={editable}
      className={cn(
        DOT,
        !several && "group-data-chosen/node:opacity-100",
        !editable && "invisible",
      )}
    />
  ));
}
