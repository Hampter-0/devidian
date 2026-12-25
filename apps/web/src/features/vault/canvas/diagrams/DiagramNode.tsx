import type { NodeProps } from "@xyflow/react";
import { useMemo } from "react";
import { cn } from "../../../../lib/cn.js";
import { useCanvasContext } from "../canvas-context.js";
import type { FlowNode } from "../canvas-model.js";
import { NodeHandles } from "../NodeHandles.js";
import { placedScene } from "./diagram-area.js";
import { DiagramView } from "./DiagramView.js";
import type { Moves } from "./moves.js";
import { DIAGRAM_NAMES } from "./names.js";
import { usePartDrag } from "./use-part-drag.js";
import { useScene } from "./use-scene.js";

const NO_MOVES: Moves = {};

interface DiagramProps {
  id: string;
  item: Extract<FlowNode["data"]["item"], { kind: "diagram" }>;
  selected: boolean;
}

function Diagram({ id, item, selected }: DiagramProps) {
  const { editable, several, setEditing, changeNodes, shift } = useCanvasContext();
  const { read, scene, failed } = useScene(item.diagram, item.text);
  const kept = item.moved ?? NO_MOVES;
  const drag = usePartDrag(kept, (moved) => {
    changeNodes([id], (before) => {
      if (before.kind !== "diagram") {
        return before;
      }
      return { ...before, moved };
    });
    if (scene) {
      // What goes past the edge makes the diagram larger there, and nothing else may jump.
      const [from, to] = [placedScene(scene, kept).area, placedScene(scene, moved).area];
      shift([id], { x: to.x - from.x, y: to.y - from.y });
    }
  });
  const placed = useMemo(() => {
    if (!scene) {
      return undefined;
    }
    return placedScene(scene, drag.moves);
  }, [scene, drag.moves]);
  const resting = useMemo(() => {
    if (!scene) {
      return undefined;
    }
    return placedScene(scene, kept).area;
  }, [scene, kept]);
  const empty = placed?.drawn.blocks.length === 0 && placed.drawn.frames.length === 0;
  const loose = editable && selected && !several && scene?.loose === true;

  return (
    <div
      data-chosen={selected || undefined}
      className={cn(
        "group/node relative rounded-sm",
        selected && "outline-1 outline-offset-8 outline-obsidian-500",
      )}
    >
      <button
        type="button"
        disabled={!editable}
        className={cn(
          "absolute bottom-full left-0 mb-3 max-w-60 truncate rounded border border-border bg-bg px-1.5 py-0.5 text-xs",
          selected && "border-obsidian-500",
        )}
        onDoubleClick={() => {
          setEditing(id);
        }}
      >
        {read.settings.title || DIAGRAM_NAMES[item.diagram]}
      </button>
      {placed && resting && !empty && (
        <DiagramView
          id={id}
          placed={placed}
          resting={resting}
          settings={read.settings}
          onDrag={(loose && drag.startDrag) || undefined}
        />
      )}
      {(!placed || empty) && (
        <p className="grid h-40 w-80 place-items-center rounded-lg border border-dashed border-border px-6 text-center text-sm text-text-muted">
          {failed && "This diagram could not be drawn"}
          {!failed && empty && "Write something in the code to see it here"}
          {!failed && !empty && "Drawing…"}
        </p>
      )}
      <NodeHandles />
    </div>
  );
}

// A diagram that is drawn from code.
export function DiagramNode({ id, data, selected }: NodeProps<FlowNode>) {
  if (data.item.kind !== "diagram") {
    return null;
  }
  return <Diagram id={id} item={data.item} selected={selected} />;
}
