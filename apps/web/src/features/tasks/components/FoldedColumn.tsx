import { cn } from "../../../lib/cn.js";
import { COLUMN_SURFACE } from "./column-surface.js";

interface FoldedColumnProps {
  name: string;
  count: number;
  onExpand: () => void;
}

// A collapsed board column: only its name, on its side.
export function FoldedColumn({ name, count, onExpand }: FoldedColumnProps) {
  return (
    <button
      type="button"
      aria-label={`Expand ${name}`}
      title="Expand group"
      onClick={onExpand}
      className={cn(
        COLUMN_SURFACE,
        "-mx-1 flex max-h-full w-10 cursor-pointer items-center gap-3 pt-2.5 pr-2 pb-2.5 pl-2 [writing-mode:vertical-lr] hover:bg-panel-raised",
      )}
    >
      <span className="truncate text-base font-medium">{name}</span>
      <span className="text-sm text-text-muted tabular-nums">{count}</span>
    </button>
  );
}
