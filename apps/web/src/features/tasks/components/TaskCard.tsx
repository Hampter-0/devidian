import { taskRef, type Task } from "@devidian/shared";
import { MoreHorizontal, Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import {
  draggedTasks,
  cardDropSpot,
  useTaskListContext,
  withModifier,
} from "../task-list-context.js";
import { CardFieldEditor } from "../fields/CardFieldEditor.js";
import { CardTitle } from "./CardTitle.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { cardImageItem } from "./card-image-menu.js";
import { CardImage } from "./CardImage.js";
import { CardFooter } from "./CardFooter.js";
import { CardSubtasks } from "./CardSubtasks.js";
import { CardProjects } from "./CardProjects.js";
import { CardTags } from "./CardTags.js";
import { taskMenu } from "./task-menu.js";
import { useCardEditing } from "./use-card-editing.js";

interface TaskCardProps {
  task: Task;
  index: number;
}

export function TaskCard({ task, index }: TaskCardProps) {
  const context = useTaskListContext();
  const { actions, drag, selection, isOpen } = context;
  const ref = taskRef(task.projectKey, task.number);
  const [subtasksOpen, setSubtasksOpen] = useState(false);
  const dragged =
    drag.dragging?.kind === "task" && drag.dragging.tasks.some(({ id }) => id === task.id);
  const highlighted = isOpen(task) || selection.has(task.id);
  const { editing, card, start, onKeyDown } = useCardEditing();

  const [first = [], ...rest] = taskMenu(task, context);
  const menu = [[cardImageItem(task, context), ...first], ...rest];

  return (
    <ContextMenu groups={menu}>
      <li
        ref={card}
        data-task={task.id}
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
          drag.over(event, cardDropSpot(event, task, index));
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
          "group relative cursor-pointer rounded-lg border border-border bg-panel-raised p-4 shadow-sm shadow-black/30 hover:border-text-muted/40",
          highlighted && "border-obsidian-500/70 bg-obsidian-500/15 hover:border-obsidian-500/70",
          dragged && "opacity-40",
        )}
      >
        <CardImage task={task} />
        <div className="flex items-start gap-2">
          <span className="relative z-10 flex h-5.5 items-center">
            <CompleteButton
              type={task.type}
              approval={task.approval}
              completed={task.completed}
              taskRef={ref}
              onToggle={() => void actions.toggle(task)}
            />
          </span>
          <CardTitle task={task} taskRef={ref} editing={editing} />
          {!editing && (
            <span className="absolute top-2 right-2 z-10 hidden rounded-lg bg-panel-raised md:group-focus-within:block md:group-hover:block">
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
        <CardTags task={task} editing={editing} />
        <CardProjects task={task} />
        {editing && <CardFieldEditor task={task} />}
        <CardFooter
          task={task}
          subtasksOpen={subtasksOpen}
          onToggleSubtasks={() => {
            setSubtasksOpen(!subtasksOpen);
          }}
        />
        {subtasksOpen && <CardSubtasks parent={task} />}
      </li>
    </ContextMenu>
  );
}
