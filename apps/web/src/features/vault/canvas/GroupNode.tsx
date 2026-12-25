import type { NodeProps } from "@xyflow/react";
import { HEX } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowNode } from "./canvas-model.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

export function GroupNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { changeNodes } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "group") {
    return null;
  }
  const color = HEX[item.color];
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative size-full rounded-xl border-[1.5px] border-dashed px-3 py-2"
      style={{
        borderColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 6%, transparent)`,
      }}
    >
      <SizeFrame selected={selected} minWidth={120} minHeight={80} />
      <EditableText
        id={id}
        text={item.text}
        label="Name of the group"
        placeholder="Group"
        maxLength={200}
        className="text-sm font-medium"
        onSave={(text) => {
          changeNodes([id], (before) => ({ ...before, text }));
        }}
      />
      <NodeHandles />
    </div>
  );
}
