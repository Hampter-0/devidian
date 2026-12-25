import type { NodeProps } from "@xyflow/react";
import type { FlowNode } from "./canvas-model.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

export function ImageNode({ data, selected }: NodeProps<FlowNode>) {
  const { item } = data;
  if (item.kind !== "image") {
    return null;
  }
  return (
    <div data-chosen={selected || undefined} className="group/node relative size-full">
      <SizeFrame selected={selected} minWidth={16} minHeight={16} keepsRatio />
      <img src={item.src} alt={item.text} draggable={false} className="size-full rounded-md" />
      <NodeHandles />
    </div>
  );
}
