import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import { FieldTypeIcon } from "./field-types.js";
import { FieldValueEditor } from "./FieldValueEditor.js";

interface PanelFieldsProps {
  task: Task;
  projectKey: string;
}

// One project's custom fields in the task's panel, and a button to add one to the project.
export function PanelFields({ task, projectKey }: PanelFieldsProps) {
  const { fieldsFor, fieldDialog } = useTaskListContext();
  return (
    <>
      {fieldsFor(projectKey).map((field) => (
        <div key={field.id} className="flex items-center gap-4">
          <span
            title={field.description ?? undefined}
            className="flex w-28 shrink-0 items-center gap-1.5 text-sm text-text-muted"
          >
            <FieldTypeIcon type={field.type} className="size-3.5 shrink-0" />
            <span className="truncate">{field.name}</span>
          </span>
          <div className="min-w-0 flex-1">
            <FieldValueEditor task={task} field={field} />
          </div>
        </div>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3"
        onClick={() => {
          fieldDialog.open({ projectKey });
        }}
      >
        <Plus />
        Add field
      </Button>
    </>
  );
}
