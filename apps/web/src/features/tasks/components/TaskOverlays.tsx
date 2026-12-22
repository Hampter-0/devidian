import { AddFieldDialog } from "../fields/AddFieldDialog.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskDialogs } from "./TaskDialogs.js";

// What can open on top of any view of tasks.
export function TaskOverlays() {
  const context = useTaskListContext();
  return (
    <>
      <TaskDialogs />
      <AddFieldDialog
        open={context.fieldDialog.request !== undefined}
        projectKey={context.fieldDialog.request?.projectKey ?? ""}
        editing={context.fieldDialog.request?.editing}
        onAdded={context.fieldDialog.request?.onAdded}
        fields={context.fields}
        onOpenChange={(next) => {
          if (!next) {
            context.fieldDialog.close();
          }
        }}
      />
    </>
  );
}
