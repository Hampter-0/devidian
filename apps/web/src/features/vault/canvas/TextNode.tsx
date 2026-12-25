import { CANVAS_TEXT_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { cn } from "../../../lib/cn.js";
import { HEX } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowNode } from "./canvas-model.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";
import { TEXT_SIZES } from "./text-sizes.js";

function colorOf(color: keyof typeof HEX) {
  if (color === "gray") {
    return undefined;
  }
  return HEX[color];
}

export function TextNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { changeNodes } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "text") {
    return null;
  }
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative size-full px-2 py-1"
      style={{ color: colorOf(item.color) }}
    >
      <SizeFrame selected={selected} />
      <EditableText
        id={id}
        text={item.text}
        label="Text"
        placeholder="Text"
        maxLength={CANVAS_TEXT_MAX}
        className={cn(TEXT_SIZES[item.textSize])}
        onSave={(text) => {
          changeNodes([id], (before) => ({ ...before, text }));
        }}
      />
      <NodeHandles />
    </div>
  );
}
