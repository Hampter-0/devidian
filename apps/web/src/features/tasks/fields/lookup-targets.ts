import type { Field, ReferenceSource } from "@devidian/shared";

const TASK_TARGETS = [
  { value: "title", label: "Name" },
  { value: "assignees", label: "Assignees" },
  { value: "dueDate", label: "Due date" },
  { value: "completed", label: "Completion" },
];

// What a lookup can show of the items a reference field points to.
export function lookupTargets(reference: Field | undefined, fields: Field[]) {
  const source: ReferenceSource = reference?.config.source ?? "tasks";
  if (source !== "tasks") {
    return [{ value: "title", label: "Name" }];
  }
  const own = fields
    .filter((field) => field.type !== "reference" && field.type !== "lookup")
    .map((field) => ({ value: `field:${field.id}`, label: field.name }));
  return [...TASK_TARGETS, ...own];
}
