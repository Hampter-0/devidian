import { asc, customField, customFieldOption, inArray, type Database } from "@devidian/db";
import { fieldConfigSchema, fieldTypeSchema, type Field, type FieldOption } from "@devidian/shared";

export const fieldColumns = {
  id: customField.id,
  name: customField.name,
  description: customField.description,
  type: customField.type,
  config: customField.config,
  inLibrary: customField.inLibrary,
  notify: customField.notify,
};

interface FieldRow {
  id: string;
  name: string;
  description: string | null;
  type: string;
  config: unknown;
  inLibrary: boolean;
  notify: boolean;
}

type Reader = Pick<Database, "select">;

async function optionsByField(db: Reader, fieldIds: string[]) {
  const byField = new Map<string, FieldOption[]>();
  if (fieldIds.length === 0) {
    return byField;
  }
  const rows = await db
    .select({
      fieldId: customFieldOption.fieldId,
      id: customFieldOption.id,
      name: customFieldOption.name,
      color: customFieldOption.color,
    })
    .from(customFieldOption)
    .where(inArray(customFieldOption.fieldId, fieldIds))
    .orderBy(asc(customFieldOption.position));
  for (const { fieldId, ...option } of rows) {
    byField.set(fieldId, [...(byField.get(fieldId) ?? []), option]);
  }
  return byField;
}

// Turns stored rows into fields, with their options in order.
export async function toFields(db: Reader, rows: FieldRow[]): Promise<Field[]> {
  const options = await optionsByField(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => ({
    ...row,
    type: fieldTypeSchema.parse(row.type),
    config: fieldConfigSchema.parse(row.config),
    options: options.get(row.id) ?? [],
  }));
}
