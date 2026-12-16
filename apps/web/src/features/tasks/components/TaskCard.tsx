import { taskRef, type Task } from "@devidian/shared";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { cn } from "../../../lib/cn.js";
import { draggedTasks, useTaskListContext, withModifier } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { LabelChips } from "./LabelChips.js";
import { PriorityIcon } from "./PriorityIcon.js";
import { SubtaskCount } from "./SubtaskCount.js";
import { taskMenu } from "./task-menu.js";

interface TaskCardProps {
  task: Task;
  index: number;
}

export function TaskCard({ task, index }: TaskCardProps) {
  const context = useTaskListContext();
  const { projectKey, people, actions, sections, drag, selection, openNumber, onOpen } = context;
  const ref = taskRef(projectKey, task.number);
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = task.number === openNumber || selection.has(task.id);

  return (
    <ContextMenu groups={taskMenu({ task, projectKey, actions, sections: sections.list, onOpen })}>
      <li
        draggable
        onDragStart={(event) => {
          drag.start(
            event,
            { kind: "task", tasks: draggedTasks(task, context) },
            event.currentTarget,
          );
        }}
        onDragEnd={drag.end}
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
          "relative cursor-pointer rounded-lg border border-border bg-panel-raised p-3 shadow-sm shadow-black/30 hover:border-text-muted/40",
          highlighted && "border-obsidian-500/70 bg-obsidian-500/15 hover:border-obsidian-500/70",
          dragged && "opacity-40",
        )}
      >
        <div className="flex items-start gap-2">
          <span className="relative z-10 pt-px">
            <CompleteButton
              completed={task.completed}
              taskRef={ref}
              onToggle={() => void actions.toggle(task)}
            />
          </span>
          {/* Stretched over the whole card, so a click anywhere on it opens the task. */}
          <button
            type="button"
            aria-label={`Open ${ref}`}
            onClick={() => {
              onOpen(task);
            }}
            className={cn(
              "min-w-0 flex-1 cursor-pointer text-left text-sm break-words after:absolute after:inset-0 after:content-['']",
              task.completed && "text-text-muted",
            )}
          >
            {task.title}
          </button>
        </div>
        {task.labels.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            <LabelChips labels={task.labels} max={6} wrap />
          </div>
        )}
        <div className="relative z-10 mt-3 flex items-center gap-1 text-xs">
          <AssigneePicker
            assignees={task.assignees}
            people={people}
            taskRef={ref}
            onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
          />
          <DueDateField
            className="h-7"
            dueDate={task.dueDate}
            completed={task.completed}
            taskRef={ref}
            onChange={(dueDate) => void actions.update(task, { dueDate })}
          />
          <SubtaskCount taskId={task.id} />
          {task.estimate !== null && (
            <span className="rounded bg-border px-1.5 text-text-muted tabular-nums">
              {task.estimate}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5 text-text-muted tabular-nums">
            {task.priority !== "none" && <PriorityIcon priority={task.priority} />}
            {ref}
          </span>
        </div>
      </li>
    </ContextMenu>
  );
}
