import type { PointerEvent } from "react";
import { cn } from "../../../../lib/cn.js";
import { CanvasIconView } from "../canvas-icons.js";
import { LinkMark } from "./LinkMark.js";
import { lookStyle } from "./measure.js";
import { frameColors } from "./part-looks.js";
import type { SceneFrame } from "./scene.js";

interface FrameViewProps {
  frame: SceneFrame;
  chosen?: boolean;
  // Something new would go in here.
  under?: boolean;
  onDrag?: (event: PointerEvent<HTMLElement>) => void;
}

// A group, a pool, a lane or a block of a sequence.
export function FrameView({ frame, chosen, under, onDrag }: FrameViewProps) {
  const { key, kind, look, x, y, width, height, upright, tag, dashed } = frame;
  const { fill, line } = frameColors(look);
  const lane = kind === "lane";
  let borderTopStyle: "dashed" | undefined;
  if (dashed) {
    borderTopStyle = "dashed";
  }
  return (
    <div
      data-part={key}
      data-in={key}
      data-chosen-part={chosen}
      className={cn(
        "absolute border",
        !lane && "rounded-lg",
        onDrag && "nodrag nopan cursor-move",
        [chosen, under].includes(true) && "outline-2 outline-obsidian-500",
      )}
      style={{
        left: x,
        top: y,
        width,
        height,
        ...lookStyle(look),
        borderColor: `color-mix(in srgb, ${line} 70%, transparent)`,
        borderTopStyle,
        backgroundColor: fill,
      }}
      onPointerDown={onDrag}
    >
      <p
        className={cn(
          "absolute flex items-center gap-1.5 font-medium whitespace-pre",
          !lane && "top-2.5 left-3",
          lane && "inset-0 justify-center",
          lane && upright && "right-auto w-9 rotate-180 border-l [writing-mode:vertical-rl]",
          lane && !upright && "bottom-auto h-9 border-b",
        )}
        style={{ borderColor: "inherit" }}
      >
        {tag && (
          <span className="rounded bg-bg/70 px-1.5 text-text-muted" style={{ color: line }}>
            {tag}
          </span>
        )}
        {look.icon && <CanvasIconView name={look.icon} className="size-4 shrink-0" />}
        <span>
          {look.label}
          <LinkMark link={look.link} />
        </span>
      </p>
    </div>
  );
}
