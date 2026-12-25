import type { NodeProps } from "@xyflow/react";
import { SquareDashed } from "lucide-react";
import { hexOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowNode } from "./canvas-model.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

// A figure: a frame with a name around a part of the canvas.
export function GroupNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { changeNodes } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "group") {
    return null;
  }
  const color = hexOf(item.color);
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative size-full rounded-sm border"
      style={{
        borderColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 3%, transparent)`,
      }}
    >
      <SizeFrame selected={selected} minWidth={80} minHeight={60} />
      <div className="absolute bottom-full left-0 mb-1.5 flex max-w-full items-center gap-1.5 rounded border border-border bg-bg px-1.5 py-0.5 text-xs">
        {selected && (
          <span className="canvas-screen-only pointer-events-none absolute -inset-px rounded border border-obsidian-500" />
        )}
        <SquareDashed aria-hidden className="size-3 shrink-0" />
        <EditableText
          id={id}
          text={item.text}
          label="Name of the figure"
          placeholder="Figure"
          maxLength={200}
          fits
          onSave={(text) => {
            changeNodes([id], (before) => ({ ...before, text }));
          }}
        />
      </div>
      <NodeHandles />
    </div>
  );
}
