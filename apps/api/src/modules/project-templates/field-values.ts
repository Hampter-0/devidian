import { shiftDay, type Field } from "@devidian/shared";
import type { Building } from "./build-project.js";

type ValueContext = Pick<Building, "ids" | "people" | "words">;

const texts = (value: unknown) =>
  [value].flat().filter((item): item is string => typeof item === "string");

function pointsTo({ type, config }: Field, id: string, { ids, people }: ValueContext) {
  if (type === "people") {
    return [id].filter((personId) => people.has(personId));
  }
  // Another project or a team is still the same one.
  if (type === "reference" && config.source !== "tasks") {
    return [id];
  }
  return ids.get(id) ?? [];
}

// The value a task gets in the new project; undefined when nothing is left of it.
export function newValue(field: Field, value: unknown, context: ValueContext) {
  if (field.type === "date" && typeof value === "number") {
    return shiftDay(context.words.startDate, value);
  }
  if (field.type === "single_select") {
    return texts(value).flatMap((id) => pointsTo(field, id, context))[0];
  }
  if (!Array.isArray(value)) {
    return value;
  }
  const kept = texts(value).flatMap((id) => pointsTo(field, id, context));
  if (kept.length === 0) {
    return undefined;
  }
  return kept;
}
