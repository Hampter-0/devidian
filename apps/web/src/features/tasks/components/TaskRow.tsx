import { taskRef, type Task } from "@devidian/shared";
import { ChevronRight, GripVertical, MoreHorizontal } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import {
  draggedTasks,
  isNestTarget,
  taskDropSpot,
  useTaskListContext,
  withModifier,
} from "../task-list-context.js";
import { CompleteButton } from "./CompleteButton.js";
import { LabelPicker } from "./LabelPicker.js";
import { SubtaskCount } from "./SubtaskCount.js";
import { SubtaskToggle } from "./SubtaskToggle.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { TaskCells } from "./TaskCells.js";
import { gridOf } from "./task-columns.js";
import { taskMenu } from "./task-menu.js";

// The highlight also fills the margin on the left, behind the drag grip.
const HOVER =
  "hover:bg-panel-raised/60 hover:shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-panel-raised)_60%,transparent)]";
const SELECTED =
  "bg-obsidian-500/15 shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-obsidian-500)_15%,transparent)] hover:bg-obsidian-500/15 hover:shadow-[-1.5rem_0_0_0_color-mix(in_oklab,var(--color-obsidian-500)_15%,transparent)]";

// Something dropped here becomes this task's subtask.
const NEST = "bg-obsidian-500/15 outline outline-1 -outline-offset-1 outline-obsidian-500";

interface TaskRowProps {
  task: Task;
  // Its place in its section, to work out where a dragged task lands.
  index: number;
}

export function TaskRow({ task, index }: TaskRowProps) {
  const context = useTaskListContext();
  const { urlOf, actions, sections, drag, selection, isOpen, onOpen } = context;
  const ref = taskRef(task.projectKey, task.number);
  const menu = taskMenu({
    task,
    url: urlOf(task),
    actions,
    sections: sections.list,
    looseName: context.looseName,
    onOpen,
    onAddSubtask: () => {
      context.subtaskRows.startAdding(task.id);
    },
  });
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = isOpen(task) || selection.has(task.id);

  const grid = gridOf(context.columns);
  return (
    <ContextMenu groups={menu}>
      <li
        style={grid.style}
        onDragOver={(event) => {
          drag.over(event, taskDropSpot(event, task, index, context));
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
          grid.className,
          highlighted && SELECTED,
          dragged && "opacity-40",
          isNestTarget(context, task) && NEST,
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
          {context.canReorder && (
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
          )}
          <SubtaskToggle task={task} taskRef={ref} />
          <CompleteButton
            completed={task.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(task)}
          />
          <span className="hidden w-12 shrink-0 text-xs sm:block text-text-muted tabular-nums">
            {context.shownRef(task)}
          </span>
          <TaskTitleInput
            title={task.title}
            completed={task.completed}
            onRename={(title) => void actions.update(task, { title })}
          />
          <SubtaskCount taskId={task.id} />
          <LabelPicker
            projectKey={task.projectKey}
            className={cn(
              "h-7 max-w-[45%] min-w-0",
              task.labels.length === 0 &&
                "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
            )}
            picked={task.labels}
            taskRef={ref}
            max={2}
            onChange={(labelIds) => void actions.update(task, { labelIds })}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Open ${ref}`}
            className="absolute right-1 hidden h-7 bg-panel-raised px-2 text-xs opacity-0 md:inline-flex group-focus-within:opacity-100 group-hover:opacity-100"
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
        <TaskCells task={task} />
      </li>
    </ContextMenu>
  );
}
