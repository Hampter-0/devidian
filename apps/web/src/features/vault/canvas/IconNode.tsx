import { CANVAS_TEXT_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { hexOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import { CanvasIconView } from "./canvas-icons.js";
import type { FlowNode } from "./canvas-model.js";
import { textStyle } from "./canvas-text.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

// An icon by itself, with words under it.
export function IconNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { changeNodes, editing } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "icon") {
    return null;
  }
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative size-full"
      style={{ color: hexOf(item.color) }}
    >
      <SizeFrame selected={selected} minWidth={16} minHeight={16} keepsRatio />
      <CanvasIconView name={item.icon} className="size-full stroke-[1.25]" />
      {(item.text !== "" || editing === id) && (
        <div className="absolute top-full left-1/2 w-40 -translate-x-1/2 pt-1">
          <EditableText
            id={id}
            text={item.text}
            label="Text of the icon"
            maxLength={CANVAS_TEXT_MAX}
            style={textStyle({ ...item, align: "center" })}
            onSave={(text) => {
              changeNodes([id], (before) => ({ ...before, text }));
            }}
          />
        </div>
      )}
      <NodeHandles />
    </div>
  );
}
