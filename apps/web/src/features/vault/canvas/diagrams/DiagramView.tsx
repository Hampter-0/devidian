import type { CanvasDiagram } from "@devidian/shared";
import { useId, type PointerEvent } from "react";
import { cn } from "../../../../lib/cn.js";
import { useCanvasContext } from "../canvas-context.js";
import { hexOf } from "../canvas-colors.js";
import { BlockView } from "./BlockView.js";
import type { PlacedScene } from "./diagram-area.js";
import { FrameView } from "./FrameView.js";
import { LegendView } from "./LegendView.js";
import { LineView } from "./LineView.js";
import { LineWords } from "./LineWords.js";
import { lookOf } from "./looks.js";
import { keysIn } from "./moves.js";
import { BranchHandles } from "./parts/BranchHandles.js";
import { GroupCorners } from "./parts/GroupCorners.js";
import { usePicking } from "./parts/use-picking.js";
import type { Area } from "./scene.js";
import type { Settings } from "./settings.js";
import type { Corner } from "./use-part-drag.js";

interface DiagramViewProps {
  id: string;
  placed: PlacedScene;
  // How large it is when nothing is being dragged.
  resting: Area;
  settings: Settings;
  diagram: CanvasDiagram;
  onDrag?: (event: PointerEvent<HTMLElement>, keys: string[]) => void;
  onResize: (event: PointerEvent<HTMLElement>, key: string, corner: Corner) => void;
}

export function DiagramView(props: DiagramViewProps) {
  const { id, placed, resting, settings, diagram, onDrag, onResize } = props;
  const { markers } = useCanvasContext();
  const own = useId();
  const { drawn, legend } = placed;
  const look = lookOf("", {}, settings);
  const { width, height } = resting;
  const watercolor = `url(#${markers}-watercolor)`;
  const picking = usePicking({ id, diagram });
  const { chosen, only, parts } = picking ?? {};
  const free = picking?.active === true && parts?.tool === "select" && onDrag !== undefined;
  const frame = drawn.frames.find(({ key, kind }) => free && kind === "group" && key === only);
  // The one under the pointer, and otherwise the one that is selected.
  const near = [picking?.hovered, only]
    .map((wanted) => drawn.blocks.find(({ key }) => free && key === wanted))
    .find((block) => block !== undefined);

  // What is selected goes along with the one that is dragged.
  function drag(event: PointerEvent<HTMLElement>, keys: string[]) {
    if (event.shiftKey) {
      return;
    }
    if (!chosen?.has(keys[0] ?? "")) {
      onDrag?.(event, keys);
      return;
    }
    const all = parts?.keys.flatMap((key) => keysIn(drawn, key));
    onDrag?.(event, [...new Set(all)]);
  }
  const startDrag = onDrag && drag;

  return (
    <div style={{ width, height }} {...picking?.handlers}>
      <div
        className={cn("absolute", drawn.loose && "size-0")}
        style={{ left: -resting.x, top: -resting.y }}
      >
        {drawn.frames.map((each) => {
          let start: ((event: PointerEvent<HTMLElement>) => void) | undefined;
          if (startDrag) {
            start = (event) => {
              startDrag(event, keysIn(drawn, each.key));
            };
          }
          return (
            <FrameView
              key={each.key}
              frame={each}
              chosen={chosen?.has(each.key)}
              under={picking?.active && parts?.over === each.key}
              onDrag={start}
            />
          );
        })}
        {drawn.bars.map(({ x, y, width: wide, height: high, color }, index) => (
          <div
            key={index}
            className="absolute z-1 rounded-sm border bg-panel-raised"
            style={{
              left: x,
              top: y,
              width: wide,
              height: high,
              borderColor: hexOf(color ?? "gray"),
            }}
          />
        ))}
        <svg aria-hidden className="pointer-events-none absolute z-1 size-px overflow-visible">
          {drawn.lines.map((line, index) => (
            <LineView
              key={line.id}
              line={line}
              id={`${own}-${String(index)}`}
              chosen={chosen?.has(line.id)}
              pickable={picking !== undefined}
            />
          ))}
        </svg>
        {drawn.blocks.map((block) => (
          <BlockView
            key={block.key}
            block={block}
            watercolor={watercolor}
            chosen={chosen?.has(block.key)}
            onDrag={startDrag}
          />
        ))}
        {drawn.lines.map((line) => (
          <LineWords
            key={line.id}
            line={line}
            look={look}
            bare={!drawn.loose}
            pickable={picking !== undefined}
          />
        ))}
        {near && (
          <BranchHandles
            key={near.key}
            block={near}
            watercolor={watercolor}
            onBranch={(way) => parts?.branch(near.key, way)}
          />
        )}
        {frame && <GroupCorners frame={frame} onResize={onResize} />}
        {drawn.legend && legend && <LegendView legend={drawn.legend} id={own} at={legend} />}
      </div>
    </div>
  );
}
