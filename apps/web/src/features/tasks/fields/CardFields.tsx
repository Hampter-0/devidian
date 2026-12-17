import type { Field, Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { fieldText } from "./field-format.js";
import { isEmptyValue } from "./field-values.js";
import { OptionChip } from "./OptionChip.js";

function Value({ task, field }: { task: Task; field: Field }) {
  const { labelsOf } = useTaskListContext();
  const value = task.fields[field.id];
  if (field.type === "single_select" || field.type === "multi_select") {
    const ids = [value].flat();
    return field.options
      .filter((option) => ids.includes(option.id))
      .map((option) => <OptionChip key={option.id} option={option} />);
  }
  return (
    <span
      title={field.name}
      className="max-w-full truncate rounded-full bg-border px-2 py-0.5 text-xs text-text-muted"
    >
      {fieldText(field, value, labelsOf(task))}
    </span>
  );
}

// The custom fields a task has a value for, small enough for a board card.
export function CardFields({ task }: { task: Task }) {
  const { fieldsFor } = useTaskListContext();
  const filled = fieldsFor(task.projectKey).filter((field) => !isEmptyValue(task.fields[field.id]));
  if (filled.length === 0) {
    return null;
  }
  return (
    <div className="relative z-10 mt-2.5 flex flex-wrap gap-1">
      {filled.map((field) => (
        <Value key={field.id} task={task} field={field} />
      ))}
    </div>
  );
}
