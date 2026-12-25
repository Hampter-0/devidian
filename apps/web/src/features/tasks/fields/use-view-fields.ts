import type { Field, Person, Task } from "@devidian/shared";
import { useMemo } from "react";
import { useFieldDialog } from "./use-field-dialog.js";
import { useFields } from "./use-fields.js";

interface ViewFieldsInput {
  projectKey: string;
  initialFields: Field[];
  otherFields: Record<string, Field[]> | undefined;
  people: Person[];
  attempt: (action: () => Promise<void>) => Promise<void>;
  refresh: () => Promise<void>;
}

// The custom fields a view knows, and how to name what their values point to.
export function useViewFields(input: ViewFieldsInput) {
  const { projectKey, people, refresh, otherFields, initialFields } = input;
  const loaded = useMemo(
    () => ({ ...otherFields, [projectKey]: initialFields }),
    [otherFields, projectKey, initialFields],
  );
  const fields = useFields(loaded, input.attempt, () => void refresh());
  const dialog = useFieldDialog();
  const names: Record<string, string> = {};
  for (const person of people) {
    names[person.id] = person.name;
  }
  return {
    fields,
    dialog,
    viewFields: fields.fieldsFor(projectKey),
    // A task has the fields of every project it is in; one without a project those of its owner.
    taskFields: (task: Task) => {
      const keys = new Set([task.projectKey, ...task.projects.map((project) => project.key)]);
      const all = [...keys].flatMap(fields.fieldsFor);
      return [...new Map(all.map((field) => [field.id, field])).values()];
    },
    fieldOf: (fieldId: string) => fields.all.find((field) => field.id === fieldId),
    labelsOf: (task: Task) => ({ ...task.fieldLabels, ...names }),
  };
}
