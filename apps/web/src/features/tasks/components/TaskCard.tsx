import { taskRef, type Task } from "@devidian/shared";
import { MoreHorizontal, Pencil } from "lucide-react";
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
import { CardFieldEditor } from "../fields/CardFieldEditor.js";
import { CardFields } from "../fields/CardFields.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CardTitle } from "./CardTitle.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { LabelChips } from "./LabelChips.js";
import { ProjectChip } from "./ProjectChip.js";
import { PriorityIcon } from "./PriorityIcon.js";
import { SubtaskCount } from "./SubtaskCount.js";
import { taskMenu } from "./task-menu.js";
import { useCardEditing } from "./use-card-editing.js";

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
  const { editing, card, start, onKeyDown } = useCardEditing();

  const menu = taskMenu({
    task,
    url: urlOf(task),
    actions,
    sections: sections.list,
    looseName: context.looseName,
    onOpen,
  });

  return (
    <ContextMenu groups={menu}>
      <li
        ref={card}
        onKeyDown={onKeyDown}
        draggable={context.canReorder && !editing}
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
          "group relative cursor-pointer rounded-lg border border-border bg-panel-raised p-3 shadow-sm shadow-black/30 hover:border-text-muted/40",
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
          <CardTitle task={task} taskRef={ref} editing={editing} />
          {!editing && (
            <span className="relative z-10 -my-1 hidden md:group-focus-within:block md:group-hover:block">
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${ref}`}
                title="Edit"
                className="size-7"
                onClick={start}
              >
                <Pencil />
              </Button>
            </span>
          )}
          {/* Touch screens have no right-click, so the menu gets a button that stays visible. */}
          <span className="relative z-10 -my-1 md:hidden">
            <DropdownMenu
              align="end"
              items={menu.flat()}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${ref}`}
                  className="size-7"
                >
                  <MoreHorizontal />
                </Button>
              }
            />
          </span>
        </div>
        {(project !== undefined || task.labels.length > 0) && (
          <div className="relative z-10 mt-2.5 flex flex-wrap gap-1">
            {project && <ProjectChip project={project} />}
            <LabelChips labels={task.labels} max={6} wrap />
          </div>
        )}
        {!editing && <CardFields task={task} />}
        {editing && <CardFieldEditor task={task} />}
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
