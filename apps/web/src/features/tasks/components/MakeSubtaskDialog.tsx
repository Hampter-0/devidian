import type { Task } from "@devidian/shared";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskSearchList } from "./TaskSearchList.js";

// Puts a task under another one of the same project.
export function MakeSubtaskDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { actions } = useTaskListContext();
  return (
    <Dialog
      open
      title="Convert to subtask"
      description="Pick the task it becomes a subtask of."
      onOpenChange={onClose}
    >
      <TaskSearchList
        exceptId={task.id}
        placeholder="Find a parent task"
        fits={(link) => link.projectKey === task.projectKey}
        onPick={(link) => {
          onClose();
          void actions.update(task, { parentId: link.id });
        }}
        onCancel={onClose}
      />
    </Dialog>
  );
}
