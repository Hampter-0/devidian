import type { Field, Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { fieldColumn } from "../use-list-options.js";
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
      .map((option) => <OptionChip key={option.id} option={option} className="h-5 px-1 text-xs" />);
  }
  return (
    <span
      title={field.name}
      className="flex h-5 max-w-full items-center truncate rounded bg-border px-1 text-xs text-text-muted"
    >
      {fieldText(field, value, labelsOf(task))}
    </span>
  );
}

// The custom fields a task has a value for, small enough for a board card.
export function CardFields({ task }: { task: Task }) {
  const { taskFields, columns } = useTaskListContext();
  const filled = taskFields(task).filter(
    (field) => columns.includes(fieldColumn(field.id)) && !isEmptyValue(task.fields[field.id]),
  );
  return filled.map((field) => <Value key={field.id} task={task} field={field} />);
}
