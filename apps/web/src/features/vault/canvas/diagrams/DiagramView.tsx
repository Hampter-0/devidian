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
import type { Area } from "./scene.js";
import type { Settings } from "./settings.js";

interface DiagramViewProps {
  id: string;
  placed: PlacedScene;
  // How large it is when nothing is being dragged.
  resting: Area;
  settings: Settings;
  onDrag?: (event: PointerEvent<HTMLElement>, keys: string[]) => void;
}

export function DiagramView({ placed, resting, settings, onDrag }: DiagramViewProps) {
  const { markers } = useCanvasContext();
  const own = useId();
  const { drawn, legend } = placed;
  const look = lookOf("", {}, settings);
  const { width, height } = resting;
  return (
    <div style={{ width, height }}>
      <div
        className={cn("absolute", drawn.loose && "size-0")}
        style={{ left: -resting.x, top: -resting.y }}
      >
        {drawn.frames.map((frame) => {
          let start: ((event: PointerEvent<HTMLElement>) => void) | undefined;
          if (onDrag) {
            start = (event) => {
              onDrag(event, keysIn(drawn, frame.key));
            };
          }
          return <FrameView key={frame.key} frame={frame} onDrag={start} />;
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
            <LineView key={line.id} line={line} id={`${own}-${String(index)}`} />
          ))}
        </svg>
        {drawn.blocks.map((block) => (
          <BlockView
            key={block.key}
            block={block}
            watercolor={`url(#${markers}-watercolor)`}
            onDrag={onDrag}
          />
        ))}
        {drawn.lines.map((line) => (
          <LineWords key={line.id} line={line} look={look} bare={!drawn.loose} />
        ))}
        {drawn.legend && legend && <LegendView legend={drawn.legend} id={own} at={legend} />}
      </div>
    </div>
  );
}
