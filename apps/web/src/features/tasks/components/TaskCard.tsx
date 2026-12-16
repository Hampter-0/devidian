import { taskRef, type Task } from "@devidian/shared";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { cn } from "../../../lib/cn.js";
import {
  draggedTasks,
  isNestTarget,
  taskDropSpot,
  useTaskListContext,
  withModifier,
} from "../task-list-context.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { LabelChips } from "./LabelChips.js";
import { ProjectChip } from "./ProjectChip.js";
import { PriorityIcon } from "./PriorityIcon.js";
import { SubtaskCount } from "./SubtaskCount.js";
import { taskMenu } from "./task-menu.js";

interface TaskCardProps {
  task: Task;
  index: number;
}

export function TaskCard({ task, index }: TaskCardProps) {
  const context = useTaskListContext();
  const { peopleFor, urlOf, actions, sections, drag, selection, isOpen, onOpen } = context;
  const ref = taskRef(task.projectKey, task.number);
  const project = context.projectOf(task);
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = isOpen(task) || selection.has(task.id);

  return (
    <ContextMenu
      groups={taskMenu({ task, url: urlOf(task), actions, sections: sections.list, onOpen })}
    >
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
          "relative cursor-pointer rounded-lg border border-border bg-panel-raised p-3 shadow-sm shadow-black/30 hover:border-text-muted/40",
          highlighted && "border-obsidian-500/70 bg-obsidian-500/15 hover:border-obsidian-500/70",
          dragged && "opacity-40",
          isNestTarget(context, task) && "border-obsidian-500 bg-obsidian-500/15",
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
        {(project !== undefined || task.labels.length > 0) && (
          <div className="relative z-10 mt-2.5 flex flex-wrap gap-1">
            {project && <ProjectChip project={project} />}
            <LabelChips labels={task.labels} max={6} wrap />
          </div>
        )}
        <div className="relative z-10 mt-3 flex items-center gap-1 text-xs">
          <AssigneePicker
            assignees={task.assignees}
            people={peopleFor(task.projectKey)}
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
            {context.shownRef(task)}
          </span>
        </div>
      </li>
    </ContextMenu>
  );
}
