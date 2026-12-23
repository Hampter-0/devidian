import type { Section, Sprint, Task } from "@devidian/shared";
import {
  ArrowRightLeft,
  CircleCheck,
  Copy,
  Eye,
  FolderInput,
  Link,
  ListTree,
  Redo2,
  Rocket,
  SquareArrowOutUpRight,
  Trash2,
} from "lucide-react";
import type { ContextMenuGroups } from "../../../components/ui/ContextMenu.js";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { sprintItems } from "../sprints/sprint-items.js";
import { TASK_TYPE_LABELS } from "../task-types.js";
import type { TaskListContextValue } from "../task-list-context.js";
import type { TaskActions } from "../use-task-list.js";

function completeLabel(task: Task) {
  if (task.completed) {
    return "Mark incomplete";
  }
  return "Mark complete";
}

// The group without a section and every section, with the task's own one ticked.
export function sectionItems(
  task: Task,
  sections: Section[],
  actions: TaskActions,
  looseName: string,
): DropdownMenuItem[] {
  const targets = [{ id: null, name: looseName }, ...sections];
  return targets.map((section) => ({
    label: section.name,
    checked: task.sectionId === section.id,
    onSelect: () => void actions.moveToSection(task, section.id),
  }));
}

function convertItems(task: Task, context: TaskListContextValue): DropdownMenuItem[] {
  const { actions, dialogs, subtasks } = context;
  const own = subtasks.get(task.id) ?? [];
  const items: DropdownMenuItem[] = TASK_TYPE_LABELS.map(([type, label]) => ({
    label,
    checked: task.type === type,
    onSelect: () => void actions.update(task, { type }),
  }));
  if (own.length === 0 && !task.parentId) {
    items.push({
      label: "Subtask…",
      onSelect: () => {
        dialogs.show("make-subtask", task);
      },
    });
  }
  if (task.parentId) {
    items.push({
      label: "Task of its own",
      onSelect: () => void actions.moveToSection(task, null),
    });
    return items;
  }
  items.push({ label: "Project", onSelect: () => void actions.convertToProject(task, own) });
  return items;
}

export function moreItems(
  task: Task,
  context: TaskListContextValue,
): [DropdownMenuItem, DropdownMenuItem, DropdownMenuItem] {
  const { actions, dialogs } = context;
  return [
    {
      label: "Duplicate task",
      icon: <Copy />,
      onSelect: () => {
        dialogs.show("duplicate", task);
      },
    },
    {
      label: "Create follow-up task",
      icon: <Redo2 />,
      shortcut: "Tab ⇧F",
      onSelect: () => void actions.followUp(task),
    },
    { label: "Convert to", icon: <ArrowRightLeft />, items: convertItems(task, context) },
  ];
}

export function deleteItem(task: Task, { actions }: TaskListContextValue): DropdownMenuItem {
  return {
    label: "Delete task",
    icon: <Trash2 />,
    shortcut: "Tab ⌫",
    danger: true,
    onSelect: () => void actions.remove(task),
  };
}

function copyLink(task: Task, { urlOf }: TaskListContextValue): DropdownMenuItem {
  return {
    label: "Copy task link",
    icon: <Link />,
    onSelect: () => void navigator.clipboard.writeText(urlOf(task)),
  };
}

// The right-click menu of a task row or card, in groups split by a line.
export function taskMenu(
  task: Task,
  context: TaskListContextValue,
  onAddSubtask?: () => void,
): ContextMenuGroups {
  const { actions, sections, onOpen, urlOf } = context;
  const [duplicate, followUp, convert] = moreItems(task, context);
  const first: DropdownMenuItem[] = [
    duplicate,
    followUp,
    {
      label: completeLabel(task),
      icon: <CircleCheck />,
      onSelect: () => void actions.toggle(task),
    },
  ];
  if (onAddSubtask) {
    first.push({ label: "Add subtask", icon: <ListTree />, onSelect: onAddSubtask });
  }
  if (sections.list.length > 0 && !task.parentId) {
    const items = sectionItems(task, sections.list, actions, context.looseName);
    first.push({ label: "Move to section", icon: <FolderInput />, items });
  }
  if (context.sprints && !task.parentId) {
    const pick = (sprint: Sprint | null) => void actions.setSprint(task, sprint);
    const items = sprintItems(context.sprints, pick, task.sprint?.id ?? null);
    first.push({ label: "Move to sprint", icon: <Rocket />, items });
  }
  return [
    [...first, convert],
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
          window.open(urlOf(task), "_blank", "noopener");
        },
      },
      copyLink(task, context),
    ],
    [deleteItem(task, context)],
  ];
}
