import { taskRef, type Task } from "@devidian/shared";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { CompleteButton } from "./CompleteButton.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface TaskRowProps {
  task: Task;
  projectKey: string;
  onToggle: (task: Task) => void;
  onRename: (task: Task, title: string) => void;
  onDelete: (task: Task) => void;
}

export function TaskRow({ task, projectKey, onToggle, onRename, onDelete }: TaskRowProps) {
  const ref = taskRef(projectKey, task.number);

  return (
    <li className="group flex items-center gap-2 border-b border-border px-2 py-1.5">
      <CompleteButton
        completed={task.completed}
        taskRef={ref}
        onToggle={() => {
          onToggle(task);
        }}
      />
      <span className="w-16 shrink-0 text-xs text-text-muted tabular-nums">{ref}</span>
      <TaskTitleInput
        title={task.title}
        completed={task.completed}
        onRename={(title) => {
          onRename(task, title);
        }}
      />
      <DropdownMenu
        align="end"
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${ref}`}
            className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
          >
            <MoreHorizontal />
          </Button>
        }
        items={[
          {
            label: "Delete task",
            icon: <Trash2 />,
            danger: true,
            onSelect: () => {
              onDelete(task);
            },
          },
        ]}
      />
    </li>
  );
}
