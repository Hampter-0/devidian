import { AttachmentCount } from "../files/AttachmentCount.js";
import { taskRef, type Task } from "@devidian/shared";
import { GripVertical } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { canNestUnder, useTaskListContext } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { CommentCount } from "./CommentCount.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { taskMenu } from "./task-menu.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { TaskCells } from "./TaskCells.js";
import { gridOf } from "./task-columns.js";
import { NAME_CELL, ROW_HOVER, ROW_SELECTED, ROW_SIZE } from "./row-highlight.js";

interface SubtaskListRowProps {
  subtask: Task;
  parent: Task;
  index: number;
}

// A subtask in the list, indented under its task; clicking the empty part opens it.
export function SubtaskListRow({ subtask, parent, index }: SubtaskListRowProps) {
  const context = useTaskListContext();
  const { actions, drag, isOpen, onOpen } = context;
  const ref = taskRef(subtask.projectKey, subtask.number);
  const grid = gridOf(context.columns);
  return (
    <ContextMenu groups={taskMenu(subtask, context)}>
      <li
        data-task={subtask.id}
        style={grid.style}
        // Dropping on a subtask puts the dragged task above or below it, under the same parent.
        onDragOver={(event) => {
          if (canNestUnder(parent, context)) {
            const at = index + Number(inLowerHalf(event));
            drag.over(event, { kind: "subtask", parentId: parent.id, index: at });
          }
        }}
        onDrop={drag.drop}
        className={cn(
          "group",
          ROW_SIZE,
          ROW_HOVER,
          grid.className,
          isOpen(subtask) && ROW_SELECTED,
        )}
      >
        <div
          className={cn(
            "relative flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-16 md:pl-24",
            NAME_CELL,
          )}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onOpen(subtask);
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
                  { kind: "task", tasks: [subtask] },
                  event.currentTarget.closest("li"),
                );
              }}
              onDragEnd={drag.end}
              className="absolute -top-px bottom-0 -left-6 hidden w-6 cursor-grab border-y border-border items-center justify-center text-text-muted opacity-0 md:flex group-hover:opacity-100"
            >
              <GripVertical className="size-4" />
            </span>
          )}
          <CompleteButton
            type={subtask.type}
            approval={subtask.approval}
            completed={subtask.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(subtask)}
          />
          <TaskTitleInput
            key={subtask.id}
            title={subtask.title}
            completed={subtask.completed}
            label="Subtask name"
            onRename={(title) => void actions.update(subtask, { title })}
          />
          <CommentCount count={subtask.commentCount} />
          <AttachmentCount count={subtask.attachmentCount} />
        </div>
        <TaskCells task={subtask} />
      </li>
    </ContextMenu>
  );
}
