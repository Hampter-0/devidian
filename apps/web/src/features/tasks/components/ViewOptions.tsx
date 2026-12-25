import type { Field } from "@devidian/shared";
import { Check, Settings2 } from "lucide-react";
import { Popover } from "radix-ui";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import type { Layout } from "../task-view-helpers.js";
import {
  builtInColumns,
  fieldColumn,
  type ListColumn,
  type ListOptionsState,
} from "../use-list-options.js";
import { useQuietFocusReturn } from "../../../components/ui/use-quiet-focus-return.js";

const COLUMN_LABELS: Record<ListColumn, string> = {
  assignees: "Assignees",
  due: "Due date",
  collaborators: "Collaborators",
  priority: "Priority",
  estimate: "Estimate",
  labels: "Labels",
  projects: "Projects",
  visibility: "Task visibility",
};

const NOT_ON_CARDS: ListColumn[] = ["visibility", "collaborators"];

interface ViewOptionsProps {
  options: ListOptionsState;
  layout: Layout;
  myTasks: boolean;
  across?: boolean;
  fields: Field[];
}

function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-border/70"
    >
      <span className="flex-1">{label}</span>
      <Check className={cn("size-4 text-obsidian-400", !on && "invisible")} />
    </button>
  );
}

function titleOf(board: boolean) {
  if (board) {
    return "Show on cards";
  }
  return "Show columns";
}

// Which columns the list shows or what is on the board's cards, and whether subtasks start open; kept in this browser.
export function ViewOptions({
  options,
  layout,
  myTasks,
  across = false,
  fields,
}: ViewOptionsProps) {
  const quiet = useQuietFocusReturn();
  const board = layout === "board";
  const columns = builtInColumns({ myTasks, across, sprints: layout === "sprints" }).filter(
    (column) => !(board && NOT_ON_CARDS.includes(column)),
  );
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="sm">
          <Settings2 />
          Options
        </Button>
      </Popover.Trigger>
      <PopoverPanel
        {...quiet}
        aria-label="View options"
        side="bottom"
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="z-40 w-64 space-y-2 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
      >
        <p className="px-2.5 pt-2 text-xs text-text-muted">{titleOf(board)}</p>
        <div>
          {columns.map((column) => (
            <Toggle
              key={column}
              label={COLUMN_LABELS[column]}
              on={!options.hidden.includes(column)}
              onClick={() => {
                options.toggleColumn(column);
              }}
            />
          ))}
          {fields.map((field) => (
            <Toggle
              key={field.id}
              label={field.name}
              on={!options.hidden.includes(fieldColumn(field.id))}
              onClick={() => {
                options.toggleColumn(fieldColumn(field.id));
              }}
            />
          ))}
        </div>
        {layout !== "sprints" && !across && (
          <div className="border-t border-border pt-1">
            <Toggle
              label="Hide empty sections"
              on={options.hideEmpty}
              onClick={() => {
                options.setHideEmpty(!options.hideEmpty);
              }}
            />
          </div>
        )}
        {!board && (
          <>
            <p className="border-t border-border px-2.5 pt-2 text-xs text-text-muted">Subtasks</p>
            <Toggle
              label="Show subtasks open"
              on={options.subtasksExpanded}
              onClick={() => {
                options.setSubtasksExpanded(!options.subtasksExpanded);
              }}
            />
          </>
        )}
      </PopoverPanel>
    </Popover.Root>
  );
}
