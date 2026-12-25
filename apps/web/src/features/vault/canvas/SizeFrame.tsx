import { NodeResizer } from "@xyflow/react";
import { useCanvasContext } from "./canvas-context.js";

interface SizeFrameProps {
  selected: boolean;
  minWidth?: number;
  minHeight?: number;
}

// The corners and edges to pull a node bigger or smaller by.
export function SizeFrame({ selected, minWidth = 40, minHeight = 30 }: SizeFrameProps) {
  const { editable } = useCanvasContext();
  return (
    <NodeResizer
      isVisible={selected && editable}
      minWidth={minWidth}
      minHeight={minHeight}
      lineClassName="border-obsidian-500"
      handleClassName="size-2.5 rounded-sm border border-obsidian-500 bg-bg pointer-coarse:size-4"
    />
  );
}
