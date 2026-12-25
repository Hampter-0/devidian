import { CANVAS_CODE_MAX } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { useMemo } from "react";
import { cn } from "../../../lib/cn.js";
import { hexOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowNode } from "./canvas-model.js";
import { LANGUAGE_NAMES } from "./canvas-names.js";
import { pixelsOf } from "./canvas-text.js";
import { EditableText } from "./EditableText.js";
import { highlighted } from "./highlight.js";
import { NodeHandles } from "./NodeHandles.js";

const CODE = "min-h-10 px-3 py-2 font-mono leading-relaxed whitespace-pre";

export function CodeNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { editing, changeNodes } = useCanvasContext();
  const { item } = data;
  const code = useMemo(() => {
    if (item.kind !== "code") {
      return null;
    }
    return highlighted(item.text, item.language);
  }, [item]);
  if (item.kind !== "code") {
    return null;
  }
  return (
    <div
      data-chosen={selected || undefined}
      className={cn(
        "group/node max-w-3xl min-w-60 rounded-lg border bg-panel",
        editing === id && "w-120",
        selected && "outline-2 outline-obsidian-500",
      )}
      style={{ borderColor: hexOf(item.color) }}
    >
      <p className="border-b border-border px-3 py-1.5 text-xs text-text-muted">
        {item.language && LANGUAGE_NAMES[item.language]}
        {!item.language && "Code"}
      </p>
      {editing === id && (
        <EditableText
          id={id}
          text={item.text}
          label="Code"
          maxLength={CANVAS_CODE_MAX}
          className={CODE}
          style={{ fontSize: pixelsOf(item.textSize ?? 12) }}
          onSave={(text) => {
            changeNodes([id], (before) => ({ ...before, text }));
          }}
        />
      )}
      {editing !== id && (
        <pre
          className={cn(CODE, "overflow-hidden", !item.text && "text-text-muted")}
          style={{ fontSize: pixelsOf(item.textSize ?? 12) }}
        >
          <code>
            {item.text && code}
            {!item.text && "Code"}
          </code>
        </pre>
      )}
      <NodeHandles />
    </div>
  );
}
