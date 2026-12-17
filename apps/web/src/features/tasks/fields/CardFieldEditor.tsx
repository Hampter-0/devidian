import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";
import { FieldTypeIcon } from "./field-types.js";
import { FieldValueEditor } from "./FieldValueEditor.js";

// A card being edited shows every custom field of its project, and a button to add one.
export function CardFieldEditor({ task }: { task: Task }) {
  const { fieldsFor, fieldDialog } = useTaskListContext();
  return (
    <div className="relative z-10 mt-2 space-y-1">
      {fieldsFor(task.projectKey).map((field) => (
        <div key={field.id} className="flex items-center gap-2 text-xs">
          <span className="flex w-24 shrink-0 items-center gap-1 text-text-muted">
            <FieldTypeIcon type={field.type} className="size-3 shrink-0" />
            <span className="truncate">{field.name}</span>
          </span>
          <div className="min-w-0 flex-1">
            <FieldValueEditor task={task} field={field} />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          fieldDialog.open({ projectKey: task.projectKey });
        }}
        className="flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-text-muted hover:bg-border/70 hover:text-text"
      >
        <Plus className="size-3.5" />
        Add field
      </button>
    </div>
  );
}
