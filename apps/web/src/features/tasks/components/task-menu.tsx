import type { Task } from "@devidian/shared";
import { CircleCheck, Eye, Link, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import type { ContextMenuGroups } from "../../../components/ui/ContextMenu.js";
import type { TaskActions } from "../use-task-list.js";

interface TaskMenuInput {
  task: Task;
  projectKey: string;
  actions: TaskActions;
  onOpen: (task: Task) => void;
}

function taskUrl(projectKey: string, number: number) {
  return `${window.location.origin}/projects/${projectKey}/list?task=${String(number)}`;
}

function completeLabel(task: Task) {
  if (task.completed) {
    return "Mark incomplete";
  }
  return "Mark complete";
}

// The right-click menu of a task row, grouped like Asana's.
export function taskMenu({ task, projectKey, actions, onOpen }: TaskMenuInput): ContextMenuGroups {
  const url = taskUrl(projectKey, task.number);
  return [
    [
      {
        label: completeLabel(task),
        icon: <CircleCheck />,
        onSelect: () => void actions.toggle(task),
      },
    ],
    [
      {
        label: "Open task details",
        icon: <Eye />,
        onSelect: () => {
          onOpen(task);
        },
      },
      {
        label: "Open in new tab",
        icon: <SquareArrowOutUpRight />,
        onSelect: () => {
          window.open(url, "_blank", "noopener");
        },
      },
      {
        label: "Copy task link",
        icon: <Link />,
        onSelect: () => void navigator.clipboard.writeText(url),
      },
    ],
    [
      {
        label: "Delete task",
        icon: <Trash2 />,
        danger: true,
        onSelect: () => void actions.remove(task),
      },
    ],
  ];
}
