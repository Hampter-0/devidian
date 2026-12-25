import { NodeResizer } from "@xyflow/react";
import { useCanvasContext } from "./canvas-context.js";

interface SizeFrameProps {
  selected: boolean;
  minWidth?: number;
  minHeight?: number;
  keepsRatio?: boolean;
}

// The corners and edges to pull a node bigger or smaller by.
export function SizeFrame({
  selected,
  minWidth = 20,
  minHeight = 20,
  keepsRatio = false,
}: SizeFrameProps) {
  const { editable, several } = useCanvasContext();
  return (
    <NodeResizer
      isVisible={selected && editable && !several}
      minWidth={minWidth}
      minHeight={minHeight}
      keepAspectRatio={keepsRatio}
      lineClassName="border-obsidian-500"
      handleClassName="size-2.5 rounded-[2px] border border-obsidian-500 bg-white pointer-events-auto pointer-coarse:size-4"
    />
  );
}
