import { cn } from "../../../../lib/cn.js";
import { CanvasIconView } from "../canvas-icons.js";
import type { Attribute } from "./entities.js";
import type { Look } from "./looks.js";
import { blockColors } from "./part-looks.js";
import { TABLE } from "./scene.js";

interface TableRowsProps {
  look: Look;
  rows: Attribute[];
}

export function TableRows({ look, rows }: TableRowsProps) {
  const { fill, line, words } = blockColors(look);
  let boxShadow: string | undefined;
  if (look.effect === "shadow") {
    boxShadow = `3px 3px 0 color-mix(in srgb, ${line} 30%, transparent)`;
  }
  return (
    <div
      className="size-full overflow-hidden rounded-lg border bg-panel"
      style={{ borderColor: line, boxShadow }}
    >
      <p
        className="flex items-center gap-2 px-3 font-semibold whitespace-pre"
        style={{ height: TABLE.head - 1, backgroundColor: fill, color: words }}
      >
        {look.icon && <CanvasIconView name={look.icon} className="size-4 shrink-0" />}
        {look.label}
      </p>
      {rows.map(({ name, type, more }, index) => (
        <p
          key={index}
          className="flex items-center gap-4 border-t border-border px-3 whitespace-pre"
          style={{ height: TABLE.row }}
        >
          <span className="flex-1">{name}</span>
          <span className="text-text-muted">{type}</span>
          <span className={cn("text-obsidian-300", !more && "hidden")}>{more}</span>
        </p>
      ))}
    </div>
  );
}
