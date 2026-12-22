import { taskRef, type Task } from "@devidian/shared";
import { ChevronRight } from "lucide-react";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CommentCount } from "./CommentCount.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { taskMenu } from "./task-menu.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

export function SubtaskRow({ subtask }: { subtask: Task }) {
  const context = useTaskListContext();
  const { peopleFor, actions, onOpen } = context;
  const ref = taskRef(subtask.projectKey, subtask.number);
  return (
    <ContextMenu groups={taskMenu(subtask, context)}>
      <li className="group flex h-9 items-center gap-2 border-b border-border px-1 hover:bg-panel-raised/60">
        <CompleteButton
          type={subtask.type}
          approval={subtask.approval}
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
        <CommentCount count={subtask.commentCount} />
        <span className="ml-auto flex shrink-0 items-center">
          <DueDateField
            className="h-7 text-xs"
            dueDate={subtask.dueDate}
            startDate={subtask.startDate}
            completed={subtask.completed}
            taskRef={ref}
            onChange={(dates) => void actions.update(subtask, dates)}
          />
          <AssigneePicker
            assignees={subtask.assignees}
            people={peopleFor(subtask.projectKey)}
            taskRef={ref}
            onChange={(assigneeIds) => void actions.update(subtask, { assigneeIds })}
          />
        </span>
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
