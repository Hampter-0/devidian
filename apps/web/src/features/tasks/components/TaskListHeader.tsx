import { Plus } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { FieldHeader } from "../fields/FieldHeader.js";
import { useTaskListContext } from "../task-list-context.js";
import { fieldIdOf, type ListColumn, type ListOptionsState } from "../use-list-options.js";
import { NAME_CELL } from "./row-highlight.js";
import { cellShown, gridOf } from "./task-columns.js";

const TITLES: Record<ListColumn, string> = {
  assignees: "Assignees",
  due: "Due date",
  collaborators: "Collaborators",
  priority: "Priority",
  estimate: "Estimate",
  labels: "Labels",
  projects: "Projects",
  visibility: "Task visibility",
};

interface TaskListHeaderProps {
  projectKey: string;
  options: ListOptionsState;
}

export function TaskListHeader({ projectKey, options }: TaskListHeaderProps) {
  const { columns, viewFields, fieldDialog } = useTaskListContext();
  const grid = gridOf(columns);
  return (
    <div
      style={grid.style}
      className={cn(
        "sticky top-0 z-20 mx-6 border-t bg-bg text-xs text-text-muted",
        grid.className,
      )}
    >
      <span className={cn("relative py-2 pl-8 md:pl-14", NAME_CELL)}>Name</span>
      {columns.map((column) => {
        const field = viewFields.find(({ id }) => id === fieldIdOf(column));
        if (field) {
          return (
            <FieldHeader
              key={column}
              field={field}
              projectKey={projectKey}
              options={options}
              className={cellShown(column)}
            />
          );
        }
        return (
          <span key={column} className={cn("px-3 py-2", cellShown(column))}>
            {TITLES[column as ListColumn]}
          </span>
        );
      })}
      <span className="hidden items-center md:flex">
        <button
          type="button"
          aria-label="Add field"
          title="Add field"
          onClick={() => {
            fieldDialog.open({ projectKey });
          }}
          className="ml-1 flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-panel-raised hover:text-text"
        >
          <Plus className="size-4" />
        </button>
      </span>
    </div>
  );
}
