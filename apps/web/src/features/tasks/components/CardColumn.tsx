import type { DragEventHandler, ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { COLUMN_SURFACE } from "./column-surface.js";
import { FoldedColumn } from "./FoldedColumn.js";

interface CardColumnProps {
  id: string;
  name: string;
  count: number;
  header: ReactNode;
  children: ReactNode;
  onDragOver?: DragEventHandler<HTMLElement>;
  onDrop?: DragEventHandler<HTMLElement>;
}

// A board column: its heading and its cards. It is as tall as its cards and scrolls by itself once
// it reaches the bottom of the page; cards can be dropped anywhere below it.
export function CardColumn(props: CardColumnProps) {
  const { id, name, count, header, children, onDragOver, onDrop } = props;
  const { folding } = useTaskListContext();
  const dropArea = { "aria-label": name, onDragOver, onDrop };
  if (folding.isFolded(id)) {
    return (
      <section {...dropArea} className="h-full shrink-0">
        <FoldedColumn
          name={name}
          count={count}
          onExpand={() => {
            folding.open(id);
          }}
        />
      </section>
    );
  }
  return (
    <section {...dropArea} className="flex h-full w-76 shrink-0 flex-col gap-2.5">
      {header}
      <ul
        aria-label={`${name} tasks`}
        className={cn(
          COLUMN_SURFACE,
          "flex min-h-0 flex-col gap-2 overflow-y-auto p-3 [scrollbar-width:thin]",
        )}
      >
        {children}
      </ul>
    </section>
  );
}
