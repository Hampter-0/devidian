import type { Field } from "@devidian/shared";
import { ChevronDown, EyeOff, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { fieldColumn, type ListOptionsState } from "../use-list-options.js";
import { FieldTypeIcon } from "./field-types.js";

interface FieldHeaderProps {
  field: Field;
  projectKey: string;
  options: ListOptionsState;
  className?: string;
}

// A custom field's column title, with a menu to edit, hide or remove it.
export function FieldHeader({ field, projectKey, options, className }: FieldHeaderProps) {
  const { fields, fieldDialog } = useTaskListContext();
  return (
    <DropdownMenu
      items={[
        {
          label: "Edit field",
          icon: <Pencil />,
          onSelect: () => {
            fieldDialog.open({ projectKey, editing: field });
          },
        },
        {
          label: "Hide column",
          icon: <EyeOff />,
          onSelect: () => {
            options.toggleColumn(fieldColumn(field.id));
          },
        },
        {
          label: "Remove field from project",
          icon: <Trash2 />,
          danger: true,
          onSelect: () => {
            void fields.remove(projectKey, field);
          },
        },
      ]}
      trigger={
        <button
          type="button"
          aria-label={`${field.name} column`}
          className={cn(
            "group flex min-w-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-left hover:bg-panel-raised hover:text-text",
            className,
          )}
        >
          <FieldTypeIcon type={field.type} className="size-3.5 shrink-0" />
          <span className="truncate">{field.name}</span>
          <ChevronDown className="ml-auto size-3.5 shrink-0 opacity-0 group-hover:opacity-100" />
        </button>
      }
    />
  );
}
