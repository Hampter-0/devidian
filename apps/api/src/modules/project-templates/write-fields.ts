import {
  and,
  customField,
  customFieldOption,
  eq,
  inArray,
  projectField,
  type Database,
} from "@devidian/db";
import type { Field } from "@devidian/shared";
import type { Building } from "./build-project.js";

const ID = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/g;

// Points the settings of a field, such as a formula, at the new fields.
function withNewIds(config: Field["config"], ids: Map<string, string>) {
  const text = JSON.stringify(config).replace(ID, (id) => ids.get(id) ?? id);
  return JSON.parse(text) as Field["config"];
}

// The fields of the template that are still in the library, which projects share.
async function inLibrary(tx: Pick<Database, "select">, fields: Field[]) {
  const ids = fields.filter((field) => field.inLibrary).map(({ id }) => id);
  if (ids.length === 0) {
    return { fields: new Set<string>(), options: new Set<string>() };
  }
  const found = await tx
    .select({ id: customField.id })
    .from(customField)
    .where(and(inArray(customField.id, ids), eq(customField.inLibrary, true)));
  const options = await tx
    .select({ id: customFieldOption.id })
    .from(customFieldOption)
    .where(inArray(customFieldOption.fieldId, ids));
  return {
    fields: new Set(found.map(({ id }) => id)),
    options: new Set(options.map(({ id }) => id)),
  };
}

export async function writeFields({ tx, projectId, content, actorId, ids }: Building) {
  const { fields } = content;
  if (fields.length === 0) {
    return;
  }
  const library = await inLibrary(tx, fields);
  const added = fields.filter(({ id }) => !library.fields.has(id));
  for (const { id, options } of fields) {
    if (!library.fields.has(id)) {
      ids.set(id, crypto.randomUUID());
      options.forEach((option) => ids.set(option.id, crypto.randomUUID()));
      continue;
    }
    ids.set(id, id);
    options
      .filter((option) => library.options.has(option.id))
      .forEach((option) => ids.set(option.id, option.id));
  }
  if (added.length > 0) {
    await tx.insert(customField).values(
      added.map(({ id, name, description, type, config, notify }) => ({
        id: ids.get(id),
        name,
        description,
        type,
        config: withNewIds(config, ids),
        notify,
        createdById: actorId,
      })),
    );
  }
  const options = added.flatMap(({ id, options: own }) =>
    own.map(({ id: optionId, name, color }, position) => ({
      id: ids.get(optionId),
      fieldId: ids.get(id) ?? "",
      name,
      color,
      position,
    })),
  );
  if (options.length > 0) {
    await tx.insert(customFieldOption).values(options);
  }
  await tx.insert(projectField).values(
    fields.map(({ id }, index) => ({
      projectId,
      fieldId: ids.get(id) ?? "",
      position: index + 1,
    })),
  );
}
