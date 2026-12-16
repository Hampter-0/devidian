import { taskRef, type Task } from "@devidian/shared";
import { ChevronRight, GripVertical, MoreHorizontal } from "lucide-react";
import type { MouseEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext, type TaskListContextValue } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { taskColumns } from "./task-columns.js";
import { taskMenu } from "./task-menu.js";

// The highlight also fills the margin on the left, behind the drag grip.
const HOVER =
  "hover:bg-panel-raised/60 hover:shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-panel-raised)_60%,transparent)]";
const SELECTED =
  "bg-obsidian-500/15 shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-obsidian-500)_15%,transparent)] hover:bg-obsidian-500/15 hover:shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-obsidian-500)_15%,transparent)]";

// Ctrl-click, or Cmd-click on a Mac, picks tasks instead of opening or editing them.
function withModifier(event: MouseEvent) {
  return event.ctrlKey || event.metaKey;
}

// Dragging a picked task takes all picked tasks along, in list order.
function draggedTasks(task: Task, { selection, ordered }: TaskListContextValue) {
  if (!selection.has(task.id)) {
    return [task];
  }
  return ordered.filter(({ id }) => selection.has(id));
}

interface TaskRowProps {
  task: Task;
  // Its place in its section, to work out where a dragged task lands.
  index: number;
}

export function TaskRow({ task, index }: TaskRowProps) {
  const context = useTaskListContext();
  const { projectKey, people, actions, sections, drag, selection, openNumber, onOpen } = context;
  const ref = taskRef(projectKey, task.number);
  const menu = taskMenu({ task, projectKey, actions, sections: sections.list, onOpen });
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = task.number === openNumber || selection.has(task.id);

  return (
    <ContextMenu groups={menu}>
      <li
        onDragOver={(event) => {
          const at = index + Number(inLowerHalf(event));
          drag.over(event, { kind: "task", sectionId: task.sectionId, index: at });
        }}
        onDrop={drag.drop}
        onMouseDownCapture={(event) => {
          if (withModifier(event)) {
            event.preventDefault();
          }
        }}
        onClickCapture={(event) => {
          if (!withModifier(event)) {
            selection.clear();
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          selection.toggle(task.id);
        }}
        data-selected={selection.has(task.id)}
        className={cn(
          "group h-9",
          HOVER,
          taskColumns,
          highlighted && SELECTED,
          dragged && "opacity-40",
        )}
      >
        {/* Clicking the empty part of the name cell opens the task. */}
        <div
          className="relative flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-14"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onOpen(task);
            }
          }}
        >
          <span
            draggable
            aria-hidden
            onDragStart={(event) => {
              drag.start(
                event,
                { kind: "task", tasks: draggedTasks(task, context) },
                event.currentTarget.closest("li"),
              );
            }}
            onDragEnd={drag.end}
            className="absolute -top-px bottom-0 -left-6 hidden w-6 cursor-grab border-y border-border items-center justify-center text-text-muted opacity-0 md:flex group-hover:opacity-100"
          >
            <GripVertical className="size-4" />
          </span>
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
            assignees={task.assignees}
            people={people}
            taskRef={ref}
            onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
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
        <div aria-hidden className="hidden md:block" />
      </li>
    </ContextMenu>
  );
}
