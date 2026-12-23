import { useTaskListContext } from "../task-list-context.js";
import type { TaskDialogKind } from "../use-task-dialogs.js";
import { CardImageDialog } from "./CardImageDialog.js";
import { DuplicateDialog } from "./DuplicateDialog.js";
import { MakeSubtaskDialog } from "./MakeSubtaskDialog.js";
import { ShareDialog } from "./ShareDialog.js";

// The dialogs any task's menu can open, from its row, its card or its panel.
export function TaskDialogs() {
  const { dialogs, findTask } = useTaskListContext();

  function taskFor(kind: TaskDialogKind) {
    return findTask(dialogs.openId(kind) ?? "");
  }

  const copied = taskFor("duplicate");
  if (copied) {
    return <DuplicateDialog task={copied} onClose={dialogs.close} />;
  }
  const shared = taskFor("share");
  if (shared) {
    return <ShareDialog task={shared} onClose={dialogs.close} />;
  }
  const nested = taskFor("make-subtask");
  if (nested) {
    return <MakeSubtaskDialog task={nested} onClose={dialogs.close} />;
  }
  for (const mode of ["latest", "hidden"] as const) {
    const pictured = taskFor(`card-image-${mode}`);
    if (pictured) {
      return <CardImageDialog task={pictured} mode={mode} onClose={dialogs.close} />;
    }
  }
  return null;
}
