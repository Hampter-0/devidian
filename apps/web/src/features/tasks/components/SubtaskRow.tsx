import { taskRef, type Task } from "@devidian/shared";
import { ChevronRight } from "lucide-react";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { taskMenu } from "./task-menu.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

export function SubtaskRow({ subtask }: { subtask: Task }) {
  const { peopleFor, urlOf, actions, onOpen } = useTaskListContext();
  const ref = taskRef(subtask.projectKey, subtask.number);
  return (
    <ContextMenu
      groups={taskMenu({ task: subtask, url: urlOf(subtask), actions, sections: [], onOpen })}
    >
      <li className="group flex h-9 items-center gap-2 border-b border-border px-1 hover:bg-panel-raised/60">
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
        <span className="ml-auto" />
        <AssigneePicker
          assignees={subtask.assignees}
          people={peopleFor(subtask.projectKey)}
          taskRef={ref}
          onChange={(assigneeIds) => void actions.update(subtask, { assigneeIds })}
        />
        <DueDateField
          className="h-7 text-xs"
          dueDate={subtask.dueDate}
          completed={subtask.completed}
          taskRef={ref}
          onChange={(dueDate) => void actions.update(subtask, { dueDate })}
        />
        <button
          type="button"
          aria-label={`Open ${ref}`}
          onClick={() => {
            onOpen(subtask);
          }}
          className="cursor-pointer rounded p-1 text-text-muted opacity-0 group-hover:opacity-100 hover:bg-border/70 hover:text-text focus-visible:opacity-100"
        >
          <ChevronRight className="size-4" />
        </button>
      </li>
    </ContextMenu>
  );
}
