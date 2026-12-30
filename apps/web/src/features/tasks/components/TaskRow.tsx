import { AttachmentCount } from "../files/AttachmentCount.js";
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
import { CommentCount } from "./CommentCount.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { MoveSectionButton } from "./MoveSectionButton.js";
import { SubtaskCount } from "./SubtaskCount.js";
import { SubtaskToggle } from "./SubtaskToggle.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { TaskCells } from "./TaskCells.js";
import { NAME_CELL, ROW_HOVER, ROW_SELECTED, ROW_SIZE } from "./row-highlight.js";
import { gridOf } from "./task-columns.js";
import { taskMenu } from "./task-menu.js";

// Something dropped here becomes this task's subtask.
const NEST = `${ROW_SELECTED} outline outline-1 -outline-offset-1 outline-obsidian-500`;

interface TaskRowProps {
  task: Task;
  // Its place in its section, to work out where a dragged task lands.
  index: number;
}

export function TaskRow({ task, index }: TaskRowProps) {
  const context = useTaskListContext();
  const { actions, drag, selection, isOpen, onOpen } = context;
  const ref = taskRef(task.projectKey, task.number);
  const menu = taskMenu(task, context, () => {
    context.subtaskRows.startAdding(task.id);
  });
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = isOpen(task) || selection.has(task.id);

  const grid = gridOf(context.columns);
  return (
    <ContextMenu groups={menu}>
      <li
        data-task={task.id}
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
          "group",
          ROW_SIZE,
          ROW_HOVER,
          grid.className,
          highlighted && ROW_SELECTED,
          dragged && "opacity-40",
          isNestTarget(context, task) && NEST,
        )}
      >
        {/* Clicking the empty part of the name cell opens the task. */}
        <div
          className={cn(
            "relative flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-8 md:pl-14",
            NAME_CELL,
          )}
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
            type={task.type}
            approval={task.approval}
            completed={task.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(task)}
          />
          <span className="hidden min-w-14 shrink-0 whitespace-nowrap text-xs sm:block text-text-muted tabular-nums">
            {context.shownRef(task)}
          </span>
          <TaskTitleInput
            title={task.title}
            completed={task.completed}
            onRename={(title) => void actions.update(task, { title })}
          />
          <span className="-ml-1 hidden shrink-0 items-center sm:flex">
            <SubtaskCount taskId={task.id} />
            <CommentCount count={task.commentCount} />
            <AttachmentCount count={task.attachmentCount} />
          </span>
          <span className="ml-auto flex shrink-0 items-center">
            <span className="hidden w-0 items-center overflow-hidden opacity-0 group-hover:w-auto group-hover:opacity-100 has-focus-visible:w-auto has-focus-visible:opacity-100 has-data-[state=open]:w-auto has-data-[state=open]:opacity-100 md:flex">
              <MoveSectionButton task={task} />
              {/* With a task open, a click on another row already shows it in the panel. */}
              {!context.panelOpen && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Open ${ref}`}
                  className="h-7 px-2 text-xs transition-none"
                  onClick={() => {
                    onOpen(task);
                  }}
                >
                  Details
                  <ChevronRight />
                </Button>
              )}
            </span>
          </span>
          {/* Touch screens have no right-click, so the menu gets a button that stays visible. */}
          <DropdownMenu
            align="end"
            items={menu.flat()}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${ref}`}
                className="size-7 md:hidden"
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
