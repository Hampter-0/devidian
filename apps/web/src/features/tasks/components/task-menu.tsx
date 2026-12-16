import type { Section, Task } from "@devidian/shared";
import {
  CircleCheck,
  Eye,
  FolderInput,
  Link,
  ListTree,
  SquareArrowOutUpRight,
  Trash2,
} from "lucide-react";
import type { ContextMenuGroups } from "../../../components/ui/ContextMenu.js";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import type { TaskActions } from "../use-task-list.js";

interface TaskMenuInput {
  task: Task;
  projectKey: string;
  actions: TaskActions;
  sections: Section[];
  onOpen: (task: Task) => void;
  onAddSubtask?: () => void;
}

export function taskUrl(projectKey: string, number: number) {
  return `${window.location.origin}/projects/${projectKey}/list?task=${String(number)}`;
}

function completeLabel(task: Task) {
  if (task.completed) {
    return "Mark incomplete";
  }
  return "Mark complete";
}

// "No section" and every section, with the task's own one ticked.
export function sectionItems(
  task: Task,
  sections: Section[],
  actions: TaskActions,
): DropdownMenuItem[] {
  const targets = [{ id: null, name: "No section" }, ...sections];
  return targets.map((section) => ({
    label: section.name,
    checked: task.sectionId === section.id,
    onSelect: () => void actions.moveToSection(task, section.id),
  }));
}

// The right-click menu of a task row, in groups split by a line.
export function taskMenu(input: TaskMenuInput): ContextMenuGroups {
  const { task, projectKey, actions, sections, onOpen, onAddSubtask } = input;
  const url = taskUrl(projectKey, task.number);
  const first: DropdownMenuItem[] = [
    {
      label: completeLabel(task),
      icon: <CircleCheck />,
      onSelect: () => void actions.toggle(task),
    },
  ];
  if (onAddSubtask) {
    first.push({ label: "Add subtask", icon: <ListTree />, onSelect: onAddSubtask });
  }
  if (sections.length > 0) {
    const items = sectionItems(task, sections, actions);
    first.push({ label: "Move to section", icon: <FolderInput />, items });
  }
  return [
    first,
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
