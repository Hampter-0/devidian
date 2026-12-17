import type { Field, FieldValue } from "@devidian/shared";
import { fieldText, isTimer, timerSeconds } from "./field-format.js";

export function isEmptyValue(value: FieldValue | undefined) {
  if (value === undefined || value === null || value === "") {
    return true;
  }
  return Array.isArray(value) && value.length === 0;
}

function idsOf(value: FieldValue | undefined): string[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string") {
    return [value];
  }
  return [];
}

// Whether a value passes a field filter: any picked id, or "set" / "none" for having a value.
export function matchesFieldFilter(value: FieldValue | undefined, picked: string[]) {
  const empty = isEmptyValue(value);
  if (picked.includes("none") && empty) {
    return true;
  }
  if (picked.includes("set") && !empty) {
    return true;
  }
  return idsOf(value).some((id) => picked.includes(id));
}

// A value to sort on: numbers and dates as they are, options in their order, the rest as text.
export function fieldSortValue(
  field: Field,
  value: FieldValue | undefined,
  labels: Record<string, string>,
): string | number | null {
  if (isEmptyValue(value)) {
    return null;
  }
  if (typeof value === "number") {
    return value;
  }
  if (isTimer(value)) {
    return timerSeconds(value);
  }
  if (field.type === "single_select" && typeof value === "string") {
    return field.options.findIndex((option) => option.id === value);
  }
  return fieldText(field, value ?? null, labels).toLowerCase();
}
