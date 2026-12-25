import type { CanvasEdge } from "@devidian/shared";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type EdgeProps,
} from "@xyflow/react";
import { cn } from "../../../lib/cn.js";
import { HEX } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import type { FlowEdge } from "./canvas-model.js";
import { EditableText } from "./EditableText.js";

const DASHES = { solid: undefined, dashed: "8 6", dotted: "2 5" };

function pathOf({ route }: CanvasEdge, props: EdgeProps<FlowEdge>) {
  if (route === "straight") {
    return getStraightPath(props);
  }
  if (route === "curve") {
    return getBezierPath(props);
  }
  return getSmoothStepPath({ ...props, borderRadius: 8, offset: 24 });
}

export function LineEdge(props: EdgeProps<FlowEdge>) {
  const { id, data, selected } = props;
  const { markers, editing, setEditing, editable, changeEdges } = useCanvasContext();
  if (!data) {
    return null;
  }
  const { item } = data;
  const [path, labelX, labelY] = pathOf(item, props);
  const markerOf = (end: CanvasEdge["end"]) => {
    if (end === "none") {
      return undefined;
    }
    return `url(#${markers}-${end}-${item.color})`;
  };
  return (
    <>
      {selected && <path d={path} className="fill-none stroke-obsidian-500/40 stroke-[7]" />}
      <BaseEdge
        id={id}
        path={path}
        markerStart={markerOf(item.start)}
        markerEnd={markerOf(item.end)}
        interactionWidth={24}
        style={{
          stroke: HEX[item.color],
          strokeWidth: 1.5,
          strokeDasharray: DASHES[item.line],
          strokeLinecap: "round",
        }}
      />
      {(item.text !== "" || editing === id) && (
        <EdgeLabelRenderer>
          <div
            onDoubleClick={() => {
              if (editable) {
                setEditing(id);
              }
            }}
            style={{
              transform: `translate(-50%, -50%) translate(${String(labelX)}px, ${String(labelY)}px)`,
            }}
            className={cn(
              "nodrag nopan pointer-events-auto absolute max-w-60 rounded bg-bg px-1.5 text-center text-xs",
              editing === id && "w-40 outline-1 outline-obsidian-500",
            )}
          >
            <EditableText
              id={id}
              text={item.text}
              label="Words on the line"
              maxLength={200}
              className="text-center"
              onSave={(text) => {
                changeEdges([id], (before) => ({ ...before, text }));
              }}
            />
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
