import { CANVAS_TEXT_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { cn } from "../../../lib/cn.js";
import { HEX, tint } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import { ICONS } from "./canvas-icons.js";
import type { FlowNode } from "./canvas-model.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { shapePath } from "./shape-path.js";
import { SizeFrame } from "./SizeFrame.js";
import { TEXT_SIZES } from "./text-sizes.js";

export function ShapeNode({ id, data, selected, width, height }: NodeProps<FlowNode>) {
  const { changeNodes } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "shape") {
    return null;
  }
  const [w, h] = [width ?? item.width, height ?? item.height];
  const Icon = item.icon && ICONS[item.icon].icon;
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative flex size-full flex-col items-center justify-center gap-1.5 px-4 py-2"
    >
      <SizeFrame selected={selected} />
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        <path
          d={shapePath(item.shape, w, h)}
          fill={tint(item.color, 18)}
          stroke={HEX[item.color]}
          strokeWidth={1.5}
        />
      </svg>
      {Icon && <Icon className="relative size-7 shrink-0" style={{ color: HEX[item.color] }} />}
      <EditableText
        id={id}
        text={item.text}
        label="Text of the shape"
        maxLength={CANVAS_TEXT_MAX}
        className={cn("relative w-full text-center", TEXT_SIZES[item.textSize])}
        onSave={(text) => {
          changeNodes([id], (before) => ({ ...before, text }));
        }}
      />
      <NodeHandles />
    </div>
  );
}
