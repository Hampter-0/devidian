import {
  COMPUTED_FIELD_TYPES,
  timerValueSchema,
  type Field,
  type FieldType,
  type FieldValue,
  type ReferenceSource,
} from "@devidian/shared";
import { z } from "zod";

export interface ValueLookups {
  existingUsers: (ids: string[]) => Promise<string[]>;
  // What of these the person may point to.
  existingReferents: (source: ReferenceSource, ids: string[]) => Promise<string[]>;
}

export type ValueCheck = { value: FieldValue } | { error: string };

const ids = z.array(z.string()).max(100);

const SHAPES: Record<FieldType, z.ZodType<FieldValue> | undefined> = {
  single_select: z.string(),
  multi_select: ids,
  date: z.iso.date(),
  people: ids,
  reference: ids,
  text: z.string().max(5000),
  number: z.number(),
  timer: timerValueSchema,
  lookup: undefined,
  formula: undefined,
  id: undefined,
};

function isEmpty(value: FieldValue) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

async function known(field: Field, wanted: string[], lookups: ValueLookups) {
  if (field.type === "people") {
    return lookups.existingUsers(wanted);
  }
  if (field.type === "reference") {
    return lookups.existingReferents(field.config.source ?? "tasks", wanted);
  }
  return field.options.map((option) => option.id);
}

async function checkIds(field: Field, value: FieldValue, lookups: ValueLookups) {
  if (typeof value !== "string" && !Array.isArray(value)) {
    return { value };
  }
  if (typeof value === "string" && field.type !== "single_select") {
    return { value };
  }
  const wanted = [...new Set([value].flat())];
  const found = new Set(await known(field, wanted, lookups));
  if (wanted.some((id) => !found.has(id))) {
    return { error: "Pick from the field's choices" };
  }
  if (typeof value === "string") {
    return { value };
  }
  return { value: wanted };
}

// Checks a value against the field's type; null, "" and [] clear it.
export async function checkValue(
  field: Field,
  raw: FieldValue,
  lookups: ValueLookups,
): Promise<ValueCheck> {
  const shape = SHAPES[field.type];
  if (COMPUTED_FIELD_TYPES.includes(field.type) || !shape) {
    return { error: "This field works out its own value" };
  }
  if (isEmpty(raw)) {
    return { value: null };
  }
  const parsed = shape.safeParse(raw);
  if (!parsed.success) {
    return { error: "That value doesn't fit the field" };
  }
  return checkIds(field, parsed.data, lookups);
}
