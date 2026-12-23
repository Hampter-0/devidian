import type { Task } from "@devidian/shared";
import { FolderPlus, Globe, ListTree, Lock, Merge, Paperclip, Printer } from "lucide-react";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import type { TaskListContextValue } from "../task-list-context.js";
import { deleteItem, moreItems } from "./task-menu.js";

function visibilityItem(task: Task, context: TaskListContextValue): DropdownMenuItem {
  const { actions, workspaceName } = context;
  if (task.isPublic) {
    return {
      label: "Make private",
      icon: <Lock />,
      onSelect: () => void actions.update(task, { isPublic: false }),
    };
  }
  return {
    label: `Make public to ${workspaceName}`,
    icon: <Globe />,
    onSelect: () => void actions.update(task, { isPublic: true }),
  };
}

interface PanelMenuActions {
  onAddSubtask: () => void;
  onAddFiles: () => void;
}

// Everything else you can do with the open task.
export function panelMenu(
  task: Task,
  context: TaskListContextValue,
  { onAddSubtask, onAddFiles }: PanelMenuActions,
): DropdownMenuItem[] {
  const { dialogs } = context;
  const items: DropdownMenuItem[] = [];
  if (!task.parentId) {
    items.push(
      {
        label: "Add to projects",
        icon: <FolderPlus />,
        shortcut: "Tab P",
        onSelect: () => {
          dialogs.show("add-project", task);
        },
      },
      { label: "Add subtask", icon: <ListTree />, shortcut: "Tab S", onSelect: onAddSubtask },
    );
  }
  items.push(
    { label: "Add files", icon: <Paperclip />, onSelect: onAddFiles },
    {
      label: "Merge duplicate tasks",
      icon: <Merge />,
      shortcut: "Tab ⇧D",
      onSelect: () => {
        dialogs.show("merge", task);
      },
    },
    ...moreItems(task, context),
    {
      label: "Print",
      icon: <Printer />,
      onSelect: () => {
        window.print();
      },
    },
  );
  if (!task.parentId) {
    items.push(visibilityItem(task, context));
  }
  return [...items, deleteItem(task, context)];
}
