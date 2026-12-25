import { STICKY_NAME_MAX, STICKY_SIZE } from "@devidian/shared";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { GripVertical, ListChecks } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { useBoardContext } from "../board/board-context.js";
import type { SectionNode } from "../board/board-nodes.js";

// A part of the board with a name; its notes move along with it.
export function SectionFrame({ data, selected }: NodeProps<SectionNode>) {
  const { section, openNotes } = data;
  const { id, name, actions } = section;
  const { onRename, onResize, onResizeEnd, onMakeTasks } = useBoardContext();
  return (
    <section
      aria-label={name || "Section without a name"}
      className={cn(
        "size-full rounded-2xl border border-border bg-panel/60",
        selected && "border-obsidian-500",
      )}
    >
      <div className="pointer-events-auto">
        <NodeResizer
          isVisible={selected}
          minWidth={STICKY_SIZE + 40}
          minHeight={STICKY_SIZE + 80}
          lineClassName="border-obsidian-500"
          handleClassName="size-2.5 rounded-sm border border-obsidian-500 bg-bg pointer-coarse:size-4"
          onResize={(_event, { x, y, width, height }) => {
            onResize(id, { x, y, width, height });
          }}
          onResizeEnd={(_event, { x, y, width, height }) => {
            onResizeEnd(id, { x, y, width, height });
          }}
        />
      </div>
      <div className="section-grip pointer-events-auto flex h-13 cursor-grab items-center gap-1.5 border-b border-border px-3 active:cursor-grabbing">
        <GripVertical aria-hidden className="size-4 shrink-0 text-text-muted" />
        <input
          key={name}
          aria-label="Name of the section"
          defaultValue={name}
          placeholder="Name"
          maxLength={STICKY_NAME_MAX}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === "Escape") {
              event.currentTarget.blur();
            }
          }}
          onBlur={(event) => {
            const next = event.target.value.trim();
            if (next !== name) {
              onRename(id, next);
            }
          }}
          className="nodrag h-8 min-w-0 flex-1 rounded-md bg-transparent px-1.5 text-lg font-semibold outline-none hover:bg-white/5 focus-visible:bg-white/5 focus-visible:outline-none"
        />
        {actions && openNotes.length > 0 && (
          <Button
            size="sm"
            variant="secondary"
            className="nodrag"
            onClick={() => {
              onMakeTasks(openNotes, true);
            }}
          >
            <ListChecks />
            To the sprint
          </Button>
        )}
      </div>
    </section>
  );
}
