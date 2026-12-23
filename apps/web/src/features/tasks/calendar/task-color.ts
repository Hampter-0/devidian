import type { Field, Task, TaskPriority } from "@devidian/shared";
import type { Choice } from "../../../components/ui/ChoiceMenu.js";
import { fieldIdOfKey } from "../view-settings.js";

const PRIORITY_COLORS: Record<TaskPriority, string | undefined> = {
  none: undefined,
  low: "#60a5fa",
  medium: "#fbbf24",
  high: "#fb923c",
  urgent: "#f87171",
};

// What the calendar colours its tasks by until someone chooses.
function usualSource(myTasks: boolean) {
  if (myTasks) {
    return "project";
  }
  return "priority";
}

export function colorSource(chosen: string, myTasks: boolean, fields: Field[]) {
  // A field that was chosen can be gone.
  if (colorChoices(myTasks, fields).some(({ value }) => value === chosen)) {
    return chosen;
  }
  return usualSource(myTasks);
}

export function colorChoices(myTasks: boolean, fields: Field[]): Choice<string>[] {
  const choices = [
    { value: "priority", label: "Priority" },
    { value: "label", label: "First label" },
    ...fields
      .filter(({ type }) => type === "single_select")
      .map(({ id, name }) => ({ value: `field:${id}`, label: name })),
    { value: "none", label: "No colour" },
  ];
  if (myTasks) {
    return [{ value: "project", label: "Project" }, ...choices];
  }
  return choices;
}

function optionOf(task: Task, field: Field | undefined) {
  return field?.options.find(({ id }) => id === task.fields[field.id]);
}

export function colorOf(task: Task, source: string, fields: Field[]) {
  if (source === "priority") {
    return PRIORITY_COLORS[task.priority];
  }
  if (source === "label") {
    return task.labels[0]?.color;
  }
  if (source === "project") {
    return task.projects[0]?.color;
  }
  return optionOf(
    task,
    fields.find(({ id }) => id === fieldIdOfKey(source)),
  )?.color;
}

export interface Mark {
  id: string;
  name: string;
  color: string;
}

// The small squares on a task: its labels and picked options that don't colour it already.
export function marksOf(task: Task, source: string, fields: Field[]): Mark[] {
  const picked = fields
    .filter(({ id }) => id !== fieldIdOfKey(source))
    .flatMap((field) => {
      const option = optionOf(task, field);
      return (option && [{ ...option, name: `${field.name}: ${option.name}` }]) ?? [];
    });
  return [...task.labels, ...picked];
}
