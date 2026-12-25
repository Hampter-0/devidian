import { CANVAS_TEXT_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { looksOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import { CanvasIconView } from "./canvas-icons.js";
import type { FlowNode } from "./canvas-model.js";
import { LINE_WIDTHS, textStyle } from "./canvas-text.js";
import { EditableText } from "./EditableText.js";
import { NodeHandles } from "./NodeHandles.js";
import { roomInside, shapePath } from "./shape-path.js";
import { SizeFrame } from "./SizeFrame.js";

export function ShapeNode({ id, data, selected, width, height }: NodeProps<FlowNode>) {
  const { changeNodes, markers } = useCanvasContext();
  const { item } = data;
  if (item.kind !== "shape") {
    return null;
  }
  const [w, h] = [width ?? item.width, height ?? item.height];
  const { fill, line, words } = looksOf(item);
  const path = shapePath(item.shape, w, h);
  let dashes: string | undefined;
  if (item.dashed) {
    dashes = "7 6";
  }
  let filter: string | undefined;
  if (item.effect === "watercolor") {
    filter = `url(#${markers}-watercolor)`;
  }
  return (
    <div
      data-chosen={selected || undefined}
      className="group/node relative flex size-full flex-col items-center justify-center gap-1.5"
      style={{ padding: roomInside(item.shape) }}
    >
      <SizeFrame selected={selected} />
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        {item.effect === "shadow" && (
          <path d={path} transform="translate(4 4)" fill={line} stroke={line} opacity={0.3} />
        )}
        <path d={path} fill={fill} filter={filter} pointerEvents="all" />
        <path
          d={path}
          fill="none"
          stroke={line}
          strokeWidth={LINE_WIDTHS[item.lineWidth ?? "m"]}
          strokeDasharray={dashes}
          strokeLinecap="round"
        />
      </svg>
      {item.icon && (
        <span className="relative shrink-0" style={{ color: words }}>
          <CanvasIconView name={item.icon} className="size-7" />
        </span>
      )}
      <EditableText
        id={id}
        text={item.text}
        label="Text of the shape"
        maxLength={CANVAS_TEXT_MAX}
        className="relative w-full"
        style={{ ...textStyle({ ...item, align: item.align ?? "center" }), color: words }}
        onSave={(text) => {
          changeNodes([id], (before) => ({ ...before, text }));
        }}
      />
      <NodeHandles />
    </div>
  );
}
