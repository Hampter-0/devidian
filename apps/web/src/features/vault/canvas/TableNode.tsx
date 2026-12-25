import type { CanvasColumn } from "@devidian/shared";
import { Position, useUpdateNodeInternals, type NodeProps } from "@xyflow/react";
import { KeyRound, Link2, Snowflake, Table2 } from "lucide-react";
import { useEffect } from "react";
import { cn } from "../../../lib/cn.js";
import { hexOf, tint } from "./canvas-colors.js";
import type { FlowNode } from "./canvas-model.js";
import { NodeHandles } from "./NodeHandles.js";

const BESIDE = [Position.Left, Position.Right];

function KeyIcon({ column }: { column: CanvasColumn }) {
  if (column.key === "primary") {
    return <KeyRound aria-label="Primary key" className="size-3.5 text-warning" />;
  }
  if (column.key === "foreign") {
    return <Link2 aria-label="Foreign key" className="size-3.5 text-obsidian-300" />;
  }
  if (column.key === "unique") {
    return <Snowflake aria-label="Unique" className="size-3.5 text-text-muted" />;
  }
  return <span className="size-3.5" />;
}

export function TableNode({ id, data, selected }: NodeProps<FlowNode>) {
  const updateInternals = useUpdateNodeInternals();
  const { item } = data;
  const columns = (item.kind === "table" && item.columns) || undefined;

  // Lines have to follow when columns change places.
  useEffect(() => {
    updateInternals(id);
  }, [id, columns, updateInternals]);

  if (item.kind !== "table") {
    return null;
  }
  return (
    <div
      data-chosen={selected || undefined}
      className={cn(
        "group/node min-w-44 rounded-lg border bg-panel text-sm",
        selected && "outline-2 outline-obsidian-500",
      )}
      style={{ borderColor: hexOf(item.color) }}
    >
      <div
        className="relative flex h-9 items-center gap-2 rounded-t-[7px] px-3 font-semibold"
        style={{ backgroundColor: tint(item.color, 30) }}
      >
        <Table2 aria-hidden className="size-4 shrink-0" />
        {item.text || "table"}
        <NodeHandles />
      </div>
      <ul>
        {item.columns.map((column) => (
          <li
            key={column.id}
            className="relative flex h-8 items-center gap-2 border-t border-border px-3"
          >
            <KeyIcon column={column} />
            <span>{column.text}</span>
            <span className="ml-auto pl-4 font-mono text-xs text-text-muted">{column.type}</span>
            <NodeHandles sides={BESIDE} prefix={`${column.id}:`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
