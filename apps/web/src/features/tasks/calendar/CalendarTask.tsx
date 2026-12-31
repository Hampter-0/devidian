import { taskRef, type Task } from "@devidian/shared";
import type { DragEvent } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { cn } from "../../../lib/cn.js";
import { textColorFor } from "../../../lib/text-color.js";
import { taskMenu } from "../components/task-menu.js";
import { draggedTasks, useTaskListContext, withModifier } from "../task-list-context.js";
import { useCalendarContext } from "./calendar-context.js";
import { StretchHandle } from "./StretchHandle.js";

interface CalendarTaskProps {
  task: Task;
  // The days it covers here; none for a task without a date.
  days?: string[];
  before?: boolean;
  after?: boolean;
  // Points an end that goes on in another week.
  pointed?: boolean;
  // Its title is next to it instead.
  untitled?: boolean;
}

function look(color: string | undefined) {
  if (!color) {
    return undefined;
  }
  return { backgroundColor: color, borderColor: color, color: textColorFor(color) };
}

function dayAt(event: DragEvent, days: string[]) {
  const box = event.currentTarget.getBoundingClientRect();
  const at = Math.floor(((event.clientX - box.left) / box.width) * days.length);
  return days[Math.max(0, Math.min(days.length - 1, at))] ?? "";
}

// A task on the calendar: a click opens it, dragging moves it and its ends stretch it.
export function CalendarTask(props: CalendarTaskProps) {
  const { task, days = [], before = false, after = false } = props;
  const { pointed = false, untitled = false } = props;
  const context = useTaskListContext();
  const { drag, colorOf } = useCalendarContext();
  const { actions, selection, isOpen, onOpen } = context;
  const ref = taskRef(task.projectKey, task.number);
  const color = colorOf(task);
  const [assignee] = task.assignees;
  const special = task.completed || task.type !== "task";
  return (
    <ContextMenu groups={taskMenu(task, context)}>
      <div
        draggable
        data-task={task.id}
        data-selected={selection.has(task.id)}
        style={look(color)}
        onDragStart={(event) => {
          const tasks = draggedTasks(task, context);
          drag.start(event, { task, tasks, day: dayAt(event, days) });
        }}
        onDragEnd={drag.end}
        onClickCapture={(event) => {
          if (!withModifier(event)) {
            selection.clear();
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          selection.toggle(task.id);
        }}
        className={cn(
          "group/task pointer-events-auto relative flex min-h-9 min-w-0 items-center gap-1.5 rounded-md border border-border bg-panel-raised px-2 py-1 text-xs font-medium",
          pointed && before && "pl-4 [clip-path:polygon(0_50%,12px_0,100%_0,100%_100%,12px_100%)]",
          pointed && after && "pr-4",
          task.completed && "opacity-55",
          drag.isHeld(task) && "opacity-40",
          (isOpen(task) || selection.has(task.id)) && "ring-2 ring-text",
        )}
      >
        <span className={cn("relative z-10 hidden group-hover/task:flex", special && "flex")}>
          <CompleteButton
            className={cn(color !== undefined && "text-inherit hover:text-inherit")}
            type={task.type}
            approval={task.approval}
            completed={task.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(task)}
          />
        </span>
        {assignee && !special && (
          <Avatar
            name={assignee.name}
            src={assignee.image}
            size="sm"
            className="-ml-0.5 size-5 text-[9px] group-hover/task:hidden"
          />
        )}
        <button
          type="button"
          aria-label={`Open ${ref}`}
          onClick={() => {
            onOpen(task);
          }}
          className={cn(
            "min-w-0 flex-1 cursor-pointer truncate text-left outline-none after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-obsidian-500",
            task.completed && "line-through",
          )}
        >
          {task.dueTime && !untitled && <span className="mr-1 opacity-75">{task.dueTime}</span>}
          {!untitled && task.title}
        </button>
        {days.length > 0 && !before && <StretchHandle task={task} side="start" />}
        {days.length > 0 && !after && <StretchHandle task={task} side="due" />}
      </div>
    </ContextMenu>
  );
}
