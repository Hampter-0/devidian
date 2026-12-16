import { taskRef, type Person, type Task } from "@devidian/shared";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import type { TaskActions } from "../use-task-list.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { taskColumns } from "./task-columns.js";
import { taskMenu } from "./task-menu.js";

interface TaskRowProps {
  task: Task;
  projectKey: string;
  people: Person[];
  selected: boolean;
  actions: TaskActions;
  onOpen: (task: Task) => void;
}

export function TaskRow({ task, projectKey, people, selected, actions, onOpen }: TaskRowProps) {
  const ref = taskRef(projectKey, task.number);
  const menu = taskMenu({ task, projectKey, actions, onOpen });

  return (
    <ContextMenu groups={menu}>
      <li
        className={cn(
          "group h-9 hover:bg-panel-raised/60",
          taskColumns,
          selected && "bg-obsidian-500/15 hover:bg-obsidian-500/15",
        )}
      >
        {/* Like Asana: clicking the empty part of the name cell opens the task. */}
        <div
          className="flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onOpen(task);
            }
          }}
        >
          <CompleteButton
            completed={task.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(task)}
          />
          <span className="hidden w-12 shrink-0 text-xs sm:block text-text-muted tabular-nums">
            {ref}
          </span>
          <TaskTitleInput
            title={task.title}
            completed={task.completed}
            onRename={(title) => void actions.update(task, { title })}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Open ${ref}`}
            className="ml-auto hidden h-7 px-2 text-xs opacity-0 md:inline-flex group-focus-within:opacity-100 group-hover:opacity-100"
            onClick={() => {
              onOpen(task);
            }}
          >
            Details
            <ChevronRight />
          </Button>
          {/* Touch screens have no right-click, so the menu gets a button that stays visible. */}
          <DropdownMenu
            align="end"
            items={menu.flat()}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${ref}`}
                className="ml-auto size-7 md:hidden"
              >
                <MoreHorizontal />
              </Button>
            }
          />
        </div>
        <div className="hidden p-0.5 md:flex">
          <AssigneePicker
            className="w-full px-1.5"
            assignee={task.assignee}
            people={people}
            taskRef={ref}
            onChange={(assigneeId) => void actions.update(task, { assigneeId })}
          />
        </div>
        <div className="flex p-0.5">
          <DueDateField
            className="w-full"
            dueDate={task.dueDate}
            completed={task.completed}
            taskRef={ref}
            onChange={(dueDate) => void actions.update(task, { dueDate })}
          />
        </div>
      </li>
    </ContextMenu>
  );
}
