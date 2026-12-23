import type { Sprint, Task } from "@devidian/shared";
import { Rocket } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { sprintItems } from "./sprint-items.js";

interface SprintPickerProps {
  task: Task;
  taskRef: string;
  sprints: Sprint[];
}

export function SprintPicker({ task, taskRef, sprints }: SprintPickerProps) {
  const { actions } = useTaskListContext();
  const name = task.sprint?.name ?? "Backlog";
  return (
    <DropdownMenu
      items={sprintItems(
        sprints,
        (sprint) => void actions.setSprint(task, sprint),
        task.sprint?.id ?? null,
      )}
      trigger={
        <button
          type="button"
          aria-label={`Sprint of ${taskRef}: ${name}`}
          className="-ml-1.5 flex h-8 min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm hover:bg-panel-raised"
        >
          <Rocket className="size-4 shrink-0 text-text-muted" />
          <span className="truncate">{name}</span>
        </button>
      }
    />
  );
}
