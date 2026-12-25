import type { CreateFieldInput, Field, UpdateFieldInput } from "@devidian/shared";
import { useServerCopy } from "../../../lib/live/use-server-copy.js";
import { addLibraryField, createField, removeField, updateField } from "./fields.api.js";

type Attempt = (action: () => Promise<void>) => Promise<void>;

function withField(fields: Field[], updated: Field) {
  return fields.map((field) => {
    if (field.id === updated.id) {
      return updated;
    }
    return field;
  });
}

// The custom fields of every project a view shows tasks from, by project key.
// `onChanged` reads the tasks again, since new ID numbers and formulas come from the server.
export function useFields(
  initial: Record<string, Field[]>,
  attempt: Attempt,
  onChanged: () => void,
) {
  const [byProject, setByProject] = useServerCopy(initial);

  function setList(projectKey: string, update: (fields: Field[]) => Field[]) {
    setByProject((current) => ({ ...current, [projectKey]: update(current[projectKey] ?? []) }));
  }

  function changeEverywhere(updated: Field) {
    setByProject((current) => {
      const next: Record<string, Field[]> = {};
      for (const [key, fields] of Object.entries(current)) {
        next[key] = withField(fields, updated);
      }
      return next;
    });
  }

  return {
    fieldsFor: (projectKey: string) => byProject[projectKey] ?? [],
    all: Object.values(byProject).flat(),
    // Resolves with the new field, or undefined when it couldn't be saved.
    create: async (projectKey: string, input: CreateFieldInput) => {
      let created: Field | undefined;
      await attempt(async () => {
        const saved = await createField(projectKey, input);
        created = saved;
        setList(projectKey, (fields) => [...fields, saved]);
        onChanged();
      });
      return created;
    },
    addFromLibrary: (projectKey: string, field: Field) =>
      attempt(async () => {
        const saved = await addLibraryField(projectKey, field.id);
        setList(projectKey, (fields) => [...fields.filter(({ id }) => id !== saved.id), saved]);
        onChanged();
      }),
    // Resolves with whether it was saved.
    update: async (field: Field, changes: UpdateFieldInput) => {
      let saved = false;
      await attempt(async () => {
        changeEverywhere(await updateField(field.id, changes));
        saved = true;
        onChanged();
      });
      return saved;
    },
    remove: (projectKey: string, field: Field) =>
      attempt(async () => {
        await removeField(projectKey, field.id);
        setList(projectKey, (fields) => fields.filter(({ id }) => id !== field.id));
      }),
  };
}

export type FieldActions = ReturnType<typeof useFields>;
