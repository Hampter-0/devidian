import type { Task } from "@devidian/shared";
import { useState } from "react";

export type TaskDialogKind =
  | "duplicate"
  | "share"
  | "merge"
  | "make-subtask"
  | "add-project"
  | "card-image-latest"
  | "card-image-hidden";

interface OpenDialog {
  kind: TaskDialogKind;
  taskId: string;
}

// Which question about a task is open; one at a time.
export function useTaskDialogs() {
  const [open, setOpen] = useState<OpenDialog | null>(null);
  return {
    show: (kind: TaskDialogKind, task: Task) => {
      setOpen({ kind, taskId: task.id });
    },
    isOpen: (kind: TaskDialogKind, task: Task) => open?.kind === kind && open.taskId === task.id,
    openId: (kind: TaskDialogKind) => {
      if (open?.kind !== kind) {
        return undefined;
      }
      return open.taskId;
    },
    close: () => {
      setOpen(null);
    },
  };
}

export type TaskDialogs = ReturnType<typeof useTaskDialogs>;
