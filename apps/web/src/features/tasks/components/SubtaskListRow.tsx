import { taskRef, type Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CompleteButton } from "./CompleteButton.js";
import { DueDateField } from "./DueDateField.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { taskMenu } from "./task-menu.js";
import { TaskTitleInput } from "./TaskTitleInput.js";
import { taskColumns } from "./task-columns.js";

// A subtask in the list, indented under its task; clicking the empty part opens it.
export function SubtaskListRow({ subtask }: { subtask: Task }) {
  const { projectKey, people, actions, openNumber, onOpen } = useTaskListContext();
  const ref = taskRef(projectKey, subtask.number);
  return (
    <ContextMenu groups={taskMenu({ task: subtask, projectKey, actions, sections: [], onOpen })}>
      <li
        className={cn(
          "group h-9 hover:bg-panel-raised/60",
          taskColumns,
          subtask.number === openNumber && "bg-obsidian-500/15",
        )}
      >
        <div
          className="flex min-w-0 cursor-pointer items-center gap-2 pr-1 pl-24"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onOpen(subtask);
            }
          }}
        >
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
            people={people}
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
        <div aria-hidden className="hidden md:block" />
      </li>
    </ContextMenu>
  );
}
