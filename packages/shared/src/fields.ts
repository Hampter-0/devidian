import { z } from "zod";
import { projectColorSchema } from "./projects.js";

export const FIELD_NAME_MAX = 60;
export const FIELD_DESCRIPTION_MAX = 500;

export const FIELD_TYPES = [
  "single_select",
  "multi_select",
  "date",
  "people",
  "reference",
  "lookup",
  "text",
  "number",
  "formula",
  "id",
  "timer",
] as const;
export const fieldTypeSchema = z.enum(FIELD_TYPES);
export type FieldType = z.infer<typeof fieldTypeSchema>;

// Fields whose value the app works out; nobody types them in.
export const COMPUTED_FIELD_TYPES: readonly FieldType[] = ["lookup", "formula", "id"];

export const REFERENCE_SOURCES = ["tasks", "projects", "teams"] as const;
export const referenceSourceSchema = z.enum(REFERENCE_SOURCES);
export type ReferenceSource = z.infer<typeof referenceSourceSchema>;

export const NUMBER_FORMATS = ["number", "percent", "currency", "custom", "none"] as const;
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "JPY", "SEK", "NOK", "DKK", "PLN"] as const;

export const numberFormatSchema = z.object({
  format: z.enum(NUMBER_FORMATS).default("number"),
  decimals: z.number().int().min(0).max(4).default(0),
  currency: z.enum(CURRENCIES).default("EUR"),
  // A custom label such as "hrs" or "km", before or after the number.
  label: z.string().trim().max(12).default(""),
  labelPosition: z.enum(["left", "right"]).default("right"),
});
export type NumberFormat = z.infer<typeof numberFormatSchema>;

// What a lookup shows of the items its reference field points to.
export const LOOKUP_TARGETS = ["title", "assignees", "dueDate", "completed"] as const;

// One shape for every type; the API checks that the type's own settings are there.
export const fieldConfigSchema = z.object({
  // Number and formula fields.
  number: numberFormatSchema.optional(),
  // Reference fields.
  source: referenceSourceSchema.optional(),
  // Lookup fields: which reference field, and what to show of what it points to.
  referenceFieldId: z.uuid().optional(),
  target: z.string().max(60).optional(),
  // Formula fields, such as Add({estimate}, {field:…}).
  expression: z.string().max(1000).optional(),
  // ID fields: DEV gives DEV-1, DEV-2…
  prefix: z
    .string()
    .trim()
    .max(10)
    .regex(/^[A-Za-z0-9]*$/, "Use letters and numbers")
    .optional(),
  // Timer fields: 01h 30m or 01:30:00.
  timerFormat: z.enum(["hm", "hms"]).optional(),
});
export type FieldConfig = z.infer<typeof fieldConfigSchema>;

export const fieldOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
});
export type FieldOption = z.infer<typeof fieldOptionSchema>;

export const fieldSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  type: fieldTypeSchema,
  config: fieldConfigSchema,
  options: z.array(fieldOptionSchema),
  // Shared in the workspace's field library, so other projects can add it.
  inLibrary: z.boolean(),
  // Tells the task's collaborators when its value changes.
  notify: z.boolean(),
});
export type Field = z.infer<typeof fieldSchema>;

const name = z
  .string()
  .trim()
  .min(1, "Give the field a name")
  .max(FIELD_NAME_MAX, `Keep it under ${String(FIELD_NAME_MAX)} characters`);

const optionInput = z.object({
  // Set for an option that already exists, so its values stay.
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Give the option a name").max(FIELD_NAME_MAX),
  color: projectColorSchema,
});

export const createFieldSchema = z.object({
  name,
  description: z.string().trim().max(FIELD_DESCRIPTION_MAX).nullable().default(null),
  type: fieldTypeSchema,
  config: fieldConfigSchema.default({}),
  options: z.array(optionInput).max(100).default([]),
  inLibrary: z.boolean().default(false),
  notify: z.boolean().default(false),
});
export type CreateFieldInput = z.input<typeof createFieldSchema>;

// The type stays; everything else can change.
export const updateFieldSchema = createFieldSchema.omit({ type: true }).partial();
export type UpdateFieldInput = z.input<typeof updateFieldSchema>;

export const timerValueSchema = z.object({
  seconds: z.number().int().min(0),
  // Set while the timer runs.
  startedAt: z.iso.datetime().nullable(),
});
export type TimerValue = z.infer<typeof timerValueSchema>;

// Option id, date, text, number, ids of people or references, a timer, or nothing.
export const fieldValueSchema = z.union([
  z.string(),
  z.number(),
  z.array(z.string()),
  timerValueSchema,
  z.null(),
]);
export type FieldValue = z.infer<typeof fieldValueSchema>;

export const setFieldValueSchema = z.object({ value: fieldValueSchema });
export type SetFieldValueInput = z.infer<typeof setFieldValueSchema>;

// Something a reference field can point to.
export const fieldChoiceSchema = z.object({ id: z.string(), label: z.string() });
export type FieldChoice = z.infer<typeof fieldChoiceSchema>;
