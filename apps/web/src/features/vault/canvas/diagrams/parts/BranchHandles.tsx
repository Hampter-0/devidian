import { Position } from "@xyflow/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../../../lib/cn.js";
import { stepTo } from "../../canvas-way.js";
import { BlockView } from "../BlockView.js";
import type { SceneBlock } from "../scene.js";

const GAP = 56;
const SIDES = [
  { way: Position.Top, name: "above", place: "bottom-full left-1/2 -translate-x-1/2 pb-2.5" },
  { way: Position.Right, name: "to the right", place: "top-1/2 left-full -translate-y-1/2 pl-2.5" },
  { way: Position.Bottom, name: "below", place: "top-full left-1/2 -translate-x-1/2 pt-2.5" },
  { way: Position.Left, name: "to the left", place: "top-1/2 right-full -translate-y-1/2 pr-2.5" },
];

interface BranchHandlesProps {
  block: SceneBlock;
  watercolor: string;
  onBranch: (way: Position) => void;
}

// Around a part: each adds something like it on that side, which shows before you click.
export function BranchHandles({ block, watercolor, onBranch }: BranchHandlesProps) {
  const [way, setWay] = useState<Position>();
  const { key, x, y, width, height } = block;
  let ghost: SceneBlock | undefined;
  if (way !== undefined) {
    let size = height;
    if (way === Position.Left || way === Position.Right) {
      size = width;
    }
    const by = stepTo(way, size + GAP);
    ghost = { ...block, x: x + by.x, y: y + by.y };
  }
  return (
    <>
      {ghost && (
        <div aria-hidden className="pointer-events-none absolute z-1 size-0 opacity-40">
          <BlockView block={ghost} watercolor={watercolor} />
        </div>
      )}
      <div
        data-part={key}
        className="canvas-screen-only pointer-events-none absolute z-2"
        style={{ left: x, top: y, width, height }}
      >
        {SIDES.map((side) => (
          <button
            key={side.way}
            type="button"
            aria-label={`Add ${side.name}`}
            className={cn(
              "nodrag nopan group/plus pointer-events-auto absolute cursor-pointer",
              side.place,
            )}
            onPointerEnter={() => {
              setWay(side.way);
            }}
            onPointerLeave={() => {
              setWay(undefined);
            }}
            onClick={() => {
              onBranch(side.way);
            }}
          >
            <span className="grid size-4 place-items-center rounded-full border border-obsidian-500 bg-bg text-obsidian-300 group-hover/plus:bg-obsidian-500 group-hover/plus:text-on-accent">
              <Plus className="size-3" />
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
