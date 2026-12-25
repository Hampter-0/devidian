import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react";
import { useId } from "react";
import { cn } from "../../../lib/cn.js";
import { hexOf } from "./canvas-colors.js";
import { useCanvasContext } from "./canvas-context.js";
import { LOOSE } from "./canvas-lines.js";
import type { FlowEdge } from "./canvas-model.js";
import { LINE_WIDTHS, textStyle } from "./canvas-text.js";
import { EditableText } from "./EditableText.js";
import { EndMarker } from "./EndMarker.js";
import { linePath } from "./line-path.js";
import { useLineDrag } from "./use-line-drag.js";

const DASHES = { solid: undefined, dashed: "8 6", dotted: "2 5" };

export function LineEdge(props: EdgeProps<FlowEdge>) {
  const { id, data, selected, source, target, sourceHandleId, targetHandleId } = props;
  const { editing, setEditing, editable, changeEdges } = useCanvasContext();
  const markers = useId();
  const loose: string[] = [];
  if (sourceHandleId === LOOSE) {
    loose.push(source);
  }
  if (targetHandleId === LOOSE) {
    loose.push(target);
  }
  const drag = useLineDrag(loose);
  if (!data) {
    return null;
  }
  const { item } = data;
  const [path, labelX, labelY] = linePath(item.route, props);
  const color = hexOf(item.color);
  const width = LINE_WIDTHS[item.lineWidth ?? "m"];
  const markerOf = (side: "start" | "end") => {
    if (item[side] === "none") {
      return undefined;
    }
    return `url(#${markers}-${side})`;
  };
  return (
    <>
      <defs>
        <EndMarker id={`${markers}-start`} end={item.start} color={color} width={width} />
        <EndMarker id={`${markers}-end`} end={item.end} color={color} width={width} />
      </defs>
      {selected && (
        <path d={path} className="canvas-screen-only fill-none stroke-obsidian-500/40 stroke-[7]" />
      )}
      <BaseEdge
        id={id}
        path={path}
        markerStart={markerOf("start")}
        markerEnd={markerOf("end")}
        interactionWidth={24}
        style={{
          stroke: color,
          strokeWidth: width,
          strokeDasharray: DASHES[item.line],
          strokeLinecap: "round",
        }}
      />
      {drag && (
        <path
          d={path}
          fill="none"
          stroke="transparent"
          strokeWidth={24}
          className="nopan cursor-move"
          onPointerDown={drag}
        />
      )}
      {selected &&
        editable &&
        [
          { x: props.sourceX, y: props.sourceY },
          { x: props.targetX, y: props.targetY },
        ].map(({ x, y }, index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={4.5}
            className="canvas-screen-only fill-white stroke-obsidian-500 stroke-[1.5]"
          />
        ))}
      {(item.text !== "" || editing === id) && (
        <EdgeLabelRenderer>
          <div
            data-id={id}
            onDoubleClick={() => {
              if (editable) {
                setEditing(id);
              }
            }}
            style={{
              ...textStyle({ ...item, textSize: item.textSize ?? 12, align: "center" }),
              transform: `translate(-50%, -50%) translate(${String(labelX)}px, ${String(labelY)}px)`,
            }}
            className={cn(
              // Lines in a figure or a selection are lifted, and these words go over them.
              "nodrag nopan pointer-events-auto absolute z-1002 max-w-60 rounded bg-bg px-1.5",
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
