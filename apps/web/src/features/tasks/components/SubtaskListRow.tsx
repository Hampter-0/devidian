import { taskRef, type Task } from "@devidian/shared";
import { GripVertical } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { taskMenu } from "./task-menu.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { columnsFor } from "./task-columns.js";
import { MyTaskCells } from "./MyTaskCells.js";

// A subtask in the list, indented under its task; clicking the empty part opens it.
export function SubtaskListRow({ subtask, index }: { subtask: Task; index: number }) {
  const context = useTaskListContext();
  const { peopleFor, urlOf, actions, drag, isOpen, onOpen } = context;
  const ref = taskRef(subtask.projectKey, subtask.number);
  return (
    <ContextMenu
      groups={taskMenu({ task: subtask, url: urlOf(subtask), actions, sections: [], onOpen })}
    >
      <li
        // Dropping on a subtask puts the dragged task above or below it, under the same parent.
        onDragOver={(event) => {
          const at = index + Number(inLowerHalf(event));
          drag.over(event, { kind: "subtask", parentId: subtask.parentId ?? "", index: at });
        }}
        onDrop={drag.drop}
        className={cn(
          "group h-9 hover:bg-panel-raised/60",
          columnsFor(context),
          isOpen(subtask) && "bg-obsidian-500/15",
        )}
      >
        <div
          className="relative flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-24"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onOpen(subtask);
            }
          }}
        >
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
            className="absolute inset-y-0 left-16 hidden w-6 cursor-grab items-center justify-center text-text-muted opacity-0 md:flex group-hover:opacity-100"
          >
            <GripVertical className="size-4" />
          </span>
          <CompleteButton
            completed={subtask.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(subtask)}
          />
          <TaskTitleInput
            key={subtask.title}
            title={subtask.title}
            completed={subtask.completed}
            label="Subtask name"
            onRename={(title) => void actions.update(subtask, { title })}
          />
        </div>
        <div className="hidden p-0.5 md:flex">
          <AssigneePicker
            className="w-full px-1.5"
            assignees={subtask.assignees}
            people={peopleFor(subtask.projectKey)}
            taskRef={ref}
            onChange={(assigneeIds) => void actions.update(subtask, { assigneeIds })}
          />
        </div>
        <div className="flex p-0.5">
          <DueDateField
            className="w-full"
            dueDate={subtask.dueDate}
            completed={subtask.completed}
            taskRef={ref}
            onChange={(dueDate) => void actions.update(subtask, { dueDate })}
          />
        </div>
        <div className="hidden p-0.5 xl:flex">
          <PriorityPicker
            className="w-full"
            priority={subtask.priority}
            taskRef={ref}
            showName
            onChange={(priority) => void actions.update(subtask, { priority })}
          />
        </div>
        <MyTaskCells task={subtask} />
        <div aria-hidden className="hidden md:block" />
      </li>
    </ContextMenu>
  );
}
