import type { Task } from "@devidian/shared";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskSearchList } from "./TaskSearchList.js";

// Asks which task to keep when this one turns out to be the same work.
export function MergeBar({ task }: { task: Task }) {
  const { actions, dialogs } = useTaskListContext();
  if (!dialogs.isOpen("merge", task)) {
    return null;
  }
  return (
    <div className="space-y-2 border-b border-border bg-panel-raised px-5 py-3 text-sm print:hidden">
      <p>
        This task will be marked complete as a duplicate. Its followers and dependencies move to the
        task you pick.
      </p>
      <div className="flex items-start gap-2">
        <TaskSearchList
          exceptId={task.id}
          placeholder="Find the task to keep"
          onPick={(link) => {
            dialogs.close();
            void actions.merge(task, link.id);
          }}
          onCancel={dialogs.close}
        />
        <Button variant="ghost" size="sm" onClick={dialogs.close}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
