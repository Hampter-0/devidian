import { z } from "zod";
import { tagPlaces, tagSchema, uniqueTags } from "./note-tags.js";

export const PROPERTY_TYPES = ["text", "list", "number", "checkbox", "date", "datetime"] as const;
export const propertyTypeSchema = z.enum(PROPERTY_TYPES);

export const PROPERTIES_MAX = 50;
export const PROPERTY_TEXT_MAX = 2000;
// The property that holds tags, besides the ones in the text.
export const TAGS = "tags";

const isTags = (name: string) => name.toLowerCase() === TAGS;

const name = z
  .string()
  .trim()
  .min(1, "Give the property a name")
  .max(60, "Keep it under 60 characters");
const plainName = name.refine((value) => !isTags(value), "That name is for tags");
const item = z.string().trim().min(1).max(200);
const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/);

export const propertyNameSchema = plainName;

export const notePropertySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tags"), name: z.literal(TAGS), value: z.array(tagSchema).max(100) }),
  z.object({ type: z.literal("text"), name: plainName, value: z.string().max(PROPERTY_TEXT_MAX) }),
  z.object({ type: z.literal("list"), name: plainName, value: z.array(item).max(100) }),
  z.object({ type: z.literal("number"), name: plainName, value: z.number().nullable() }),
  z.object({ type: z.literal("checkbox"), name: plainName, value: z.boolean() }),
  z.object({ type: z.literal("date"), name: plainName, value: z.iso.date().nullable() }),
  // Without a time zone: it is the same time for everyone.
  z.object({ type: z.literal("datetime"), name: plainName, value: localTime.nullable() }),
]);

export const notePropertiesSchema = z
  .array(notePropertySchema)
  .max(PROPERTIES_MAX)
  .refine(
    (properties) =>
      new Set(properties.map((property) => property.name.toLowerCase())).size === properties.length,
    "A note has each property once",
  );

export const savePropertiesSchema = z.object({
  properties: notePropertiesSchema,
  // What they were, so nobody overwrites what they haven't seen.
  before: notePropertiesSchema,
});

// A property that notes in a vault have.
export const knownPropertySchema = z.object({ name: z.string(), type: propertyTypeSchema });

export type PropertyType = z.infer<typeof propertyTypeSchema>;
export type NoteProperty = z.infer<typeof notePropertySchema>;
export type SavePropertiesInput = z.infer<typeof savePropertiesSchema>;
export type KnownProperty = z.infer<typeof knownPropertySchema>;

export function propertyTags(properties: NoteProperty[]) {
  return properties.flatMap((property) => {
    if (property.type !== "tags") {
      return [];
    }
    return property.value;
  });
}

// The tags of a note, from its properties and its text.
export function tagsOf(markdown: string, properties: NoteProperty[]) {
  return uniqueTags([...propertyTags(properties), ...tagPlaces(markdown).map(({ tag }) => tag)]);
}

export function emptyProperty(called: string, type: PropertyType): NoteProperty {
  if (type === "text") {
    return { name: called, type, value: "" };
  }
  if (type === "list") {
    return { name: called, type, value: [] };
  }
  if (type === "checkbox") {
    return { name: called, type, value: false };
  }
  return { name: called, type, value: null };
}

function asText({ value }: NoteProperty) {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  if (value === null || value === false) {
    return "";
  }
  return String(value);
}

function dayAndTime(text: string) {
  const [, day = null, time = "09:00"] =
    /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/.exec(text) ?? [];
  return { day, time };
}

// Keeps what a value can still say as another type, such as the number in a text.
export function withType(property: NoteProperty, type: PropertyType): NoteProperty {
  const called = property.name;
  const text = asText(property).trim();
  const { day, time } = dayAndTime(text);
  let value: unknown = null;
  if (type === "text") {
    value = text;
  }
  if (type === "list") {
    value = text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  }
  if (type === "checkbox") {
    value = ["true", "yes", "1"].includes(text.toLowerCase());
  }
  if (type === "number" && text !== "") {
    value = Number(text.replace(",", "."));
  }
  if (type === "date") {
    value = day;
  }
  if (type === "datetime" && day) {
    value = `${day}T${time}`;
  }
  const changed = notePropertySchema.safeParse({ name: called, type, value });
  return changed.data ?? emptyProperty(called, type);
}
