import type { PointerEvent } from "react";
import { cn } from "../../../../lib/cn.js";
import { CanvasIconView } from "../canvas-icons.js";
import { roomInside, shapePath } from "../shape-path.js";
import { LinkMark } from "./LinkMark.js";
import type { Look } from "./looks.js";
import { ICON, lookStyle } from "./measure.js";
import { blockColors } from "./part-looks.js";
import { MARK, type SceneBlock } from "./scene.js";
import { TableRows } from "./TableRows.js";

interface DrawnShapeProps {
  look: Look;
  width: number;
  height: number;
  watercolor: string;
}

function DrawnShape({ look, width, height, watercolor }: DrawnShapeProps) {
  const { fill, line } = blockColors(look);
  const path = shapePath(look.shape ?? "rounded", width, height);
  let filter: string | undefined;
  if (look.effect === "watercolor") {
    filter = watercolor;
  }
  return (
    <svg aria-hidden className="absolute top-0 left-0 overflow-visible" style={{ width, height }}>
      {look.effect === "shadow" && (
        <path d={path} transform="translate(3 3)" fill={line} opacity={0.3} />
      )}
      <path d={path} fill={fill} filter={filter} />
      <path d={path} fill="none" stroke={line} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

interface BlockViewProps {
  block: SceneBlock;
  watercolor: string;
  chosen?: boolean;
  // Left out when it can't be dragged.
  onDrag?: (event: PointerEvent<HTMLElement>, keys: string[]) => void;
}

export function BlockView({ block, watercolor, chosen, onDrag }: BlockViewProps) {
  const { key, kind, look, x, y, width, height, rows, parent } = block;
  const { words } = blockColors(look);
  const shape = look.shape ?? "rounded";
  const place = {
    className: cn(
      "absolute rounded-sm",
      onDrag && "nodrag nopan cursor-move",
      chosen && "outline-2 outline-offset-4 outline-obsidian-500",
    ),
    onPointerDown: (event: PointerEvent<HTMLElement>) => onDrag?.(event, [key]),
    "data-part": key,
    "data-in": parent,
    "data-chosen-part": chosen,
  };
  let icon = ICON;
  if (kind === "head") {
    icon = 18;
  }
  const box = { left: x, top: y, width, height };

  if (kind === "caption") {
    const plain = look.icon !== undefined && !look.shape;
    return (
      <div
        {...place}
        className={cn(place.className, "flex flex-col items-center")}
        style={{ ...box, ...lookStyle(look) }}
      >
        <div className="relative shrink-0" style={{ width: MARK, height: MARK }}>
          <DrawnShape look={look} width={MARK} height={MARK} watercolor={watercolor} />
          {look.icon && (
            <span className="absolute inset-0 grid place-items-center" style={{ color: words }}>
              <CanvasIconView
                name={look.icon}
                className={cn(plain && "size-8", !plain && "size-5")}
              />
            </span>
          )}
        </div>
        <p
          className={cn(
            "mt-1.5 text-center",
            look.wrap && "wrap-anywhere whitespace-pre-wrap",
            !look.wrap && "whitespace-pre",
          )}
        >
          {look.label}
          <LinkMark link={look.link} />
        </p>
      </div>
    );
  }
  if (kind === "table") {
    return (
      <div {...place} style={{ ...box, ...lookStyle(look) }}>
        <TableRows look={look} rows={rows ?? []} />
      </div>
    );
  }
  return (
    <div {...place} style={{ ...box, ...lookStyle(look), color: words }}>
      <DrawnShape look={look} width={width} height={height} watercolor={watercolor} />
      <div
        className={cn(
          "relative flex size-full items-center justify-center gap-1.5 text-center",
          kind !== "head" && "flex-col",
          look.wrap && "wrap-anywhere whitespace-pre-wrap",
          !look.wrap && "whitespace-pre",
        )}
        style={{ padding: roomInside(shape), paddingInline: 8 }}
      >
        {look.icon && (
          <span style={{ width: icon, height: icon }} className="shrink-0">
            <CanvasIconView name={look.icon} className="size-full" />
          </span>
        )}
        <span>
          {look.label}
          <LinkMark link={look.link} />
        </span>
      </div>
    </div>
  );
}
