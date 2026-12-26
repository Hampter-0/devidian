import type { NodeProps } from "@xyflow/react";
import { CodeXml } from "lucide-react";
import { useContext, useEffect, useMemo } from "react";
import { cn } from "../../../../lib/cn.js";
import { useCanvasContext } from "../canvas-context.js";
import type { FlowNode } from "../canvas-model.js";
import { NodeHandles } from "../NodeHandles.js";
import { placedScene } from "./diagram-area.js";
import { DiagramView } from "./DiagramView.js";
import { keysIn, type Moves } from "./moves.js";
import { DIAGRAM_NAMES } from "./names.js";
import { PartsContext } from "./parts/parts-context.js";
import { moved, usePartDrag } from "./use-part-drag.js";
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
  const parts = useContext(PartsContext);
  const drop = (next: Moves) => {
    changeNodes([id], (before) => {
      if (before.kind !== "diagram") {
        return before;
      }
      return { ...before, moved: next };
    });
    if (scene) {
      // What goes past the edge makes the diagram larger there, and nothing else may jump.
      const [from, to] = [placedScene(scene, kept).area, placedScene(scene, next).area];
      shift([id], { x: to.x - from.x, y: to.y - from.y });
    }
  };
  const drag = usePartDrag(kept, drop);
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
  useEffect(() => {
    if (!parts || !scene || !selected) {
      return undefined;
    }
    const { drawn, area: whole } = placedScene(scene, kept);
    parts.register(id, {
      areas: () =>
        new Map(
          [...drawn.frames, ...drawn.blocks].map((area) => [
            area.key,
            { ...area, x: area.x - whole.x, y: area.y - whole.y },
          ]),
        ),
      move: (by) => {
        let next = kept;
        for (const [key, place] of by) {
          next = moved(next, keysIn(drawn, key), place);
        }
        drop(next);
      },
      resize: (key, grow) => {
        drop({ ...kept, [key]: { x: 0, y: 0, ...kept[key], grow } });
      },
    });
    return () => {
      parts.register(id, undefined);
    };
  });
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
      <div className="absolute bottom-full left-0 mb-3 flex w-full min-w-max items-end justify-between gap-2">
        <button
          type="button"
          disabled={!editable}
          className={cn(
            "max-w-60 truncate rounded border border-border bg-bg px-1.5 py-0.5 text-xs",
            selected && "border-obsidian-500",
          )}
          onDoubleClick={() => {
            setEditing(id);
          }}
        >
          {read.settings.title || DIAGRAM_NAMES[item.diagram]}
        </button>
        {selected && editable && !several && (
          <button
            type="button"
            className="canvas-screen-only nodrag flex cursor-pointer items-center gap-1 rounded border border-border bg-panel px-1.5 py-0.5 text-xs text-text-muted hover:text-text"
            onClick={() => {
              setEditing(id);
            }}
          >
            <CodeXml className="size-3" /> Code editor
          </button>
        )}
      </div>
      {placed && resting && !empty && (
        <DiagramView
          id={id}
          placed={placed}
          resting={resting}
          settings={read.settings}
          diagram={item.diagram}
          onDrag={(loose && drag.startDrag) || undefined}
          onResize={drag.startResize}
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
