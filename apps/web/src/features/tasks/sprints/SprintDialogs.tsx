import type { Sprint, Task } from "@devidian/shared";
import { CompleteSprintDialog } from "./CompleteSprintDialog.js";
import { DeleteSprintDialog } from "./DeleteSprintDialog.js";
import { totalsOf } from "./sprint-groups.js";
import { SprintFormDialog } from "./SprintFormDialog.js";
import type { SprintActions } from "./use-sprints.js";

export type SprintDialogKind = "create" | "edit" | "start" | "complete" | "delete";

export interface OpenSprintDialog {
  kind: SprintDialogKind;
  sprint?: Sprint;
}

interface SprintDialogsProps {
  dialog: OpenSprintDialog | undefined;
  tasks: Task[];
  sprints: SprintActions;
  onClose: () => void;
}

export function SprintDialogs({ dialog, tasks, sprints, onClose }: SprintDialogsProps) {
  if (!dialog) {
    return null;
  }
  const { kind, sprint } = dialog;
  const shared = { sprints, onClose };
  if (kind === "complete" && sprint) {
    const totals = totalsOf(tasks.filter((task) => task.sprint?.id === sprint.id));
    return <CompleteSprintDialog {...shared} sprint={sprint} totals={totals} />;
  }
  if (kind === "delete" && sprint) {
    return <DeleteSprintDialog {...shared} sprint={sprint} />;
  }
  if (kind === "edit" || kind === "start") {
    return <SprintFormDialog {...shared} mode={kind} sprint={sprint} />;
  }
  return <SprintFormDialog {...shared} mode="create" />;
}
