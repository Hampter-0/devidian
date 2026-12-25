import { CANVAS_TEXT_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { hexOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowNode } from "./canvas-model.js";
import { textStyle } from "./canvas-text.js";
import { EditableText } from "./EditableText.js";
import { withFit } from "./fit-text.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

export function TextNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { changeNodes, drop } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "text") {
    return null;
  }
  return (
    <div data-chosen={selected || undefined} className="group/node relative size-full px-1.5 py-1">
      <SizeFrame selected={selected} />
      <EditableText
        id={id}
        text={item.text}
        label="Text"
        placeholder="Text"
        maxLength={CANVAS_TEXT_MAX}
        style={{ ...textStyle(item), color: hexOf(item.color) }}
        fits
        onSave={(text) => {
          changeNodes([id], (before) => {
            if (before.kind !== "text") {
              return before;
            }
            return withFit(before, { ...before, text });
          });
        }}
        onEmpty={() => {
          drop(id);
        }}
      />
      <NodeHandles />
    </div>
  );
}
