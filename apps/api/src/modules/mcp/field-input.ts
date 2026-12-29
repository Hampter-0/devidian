import type { Field, FieldValue } from "@devidian/shared";
import { z } from "zod";
import { findByName } from "./find-by-name.js";
import type { ProjectDetails } from "./project-details.js";
import { personIds } from "./task-changes.js";
import type { ToolParts } from "./tool-parts.js";
import { ToolProblem } from "./tool-problem.js";

export const fieldInput = z
  .union([z.string(), z.number(), z.array(z.string())])
  .nullable()
  .describe("Text, a number, a date, the name of an option, or a list of names; null for nothing");

const EDITED_ELSEWHERE = ["reference", "timer"];

// Turns names into what a custom field keeps.
export function fieldValueFrom(
  field: Field,
  value: z.infer<typeof fieldInput>,
  details: ProjectDetails,
  me: ToolParts["me"],
): FieldValue {
  if (EDITED_ELSEWHERE.includes(field.type)) {
    throw new ToolProblem(`"${field.name}" is a ${field.type} field, which only the app can fill.`);
  }
  if (value === null || typeof value === "number") {
    return value;
  }
  const names = [value].flat();
  if (field.type === "people") {
    return personIds(names, details, me);
  }
  if (field.type === "multi_select") {
    return names.map((name) => findByName(field.options, name, "option").id);
  }
  if (field.type === "single_select" && typeof value === "string") {
    return findByName(field.options, value, "option").id;
  }
  return value;
}
