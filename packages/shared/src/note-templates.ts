import { z } from "zod";
import { changeCanvasText, type Canvas } from "./canvas.js";
import {
  notePropertiesSchema,
  PROPERTIES_MAX,
  PROPERTY_TEXT_MAX,
  propertyTags,
  TAGS,
  type NoteProperty,
} from "./note-properties.js";
import { uniqueTags } from "./note-tags.js";

const time = /^([01]\d|2[0-3]):[0-5]\d$/;

// What time it is for whoever makes the note, as the server can't know their time zone.
export const localMomentSchema = z.object({
  day: z.iso.date(),
  time: z.string().regex(time),
});

export const templateUseSchema = localMomentSchema.extend({ id: z.uuid() });

const place = z.uuid().nullable();

export const vaultSettingsSchema = z.object({
  // Every note in it, or in a folder under it, is a template.
  templatesFolderId: place,
  dailyFolderId: place,
  // What a new daily note starts with.
  dailyTemplateId: place,
});

export type LocalMoment = z.infer<typeof localMomentSchema>;
export type TemplateUse = z.infer<typeof templateUseSchema>;
export type VaultSettings = z.infer<typeof vaultSettingsSchema>;

export interface TemplateWords extends LocalMoment {
  title: string;
}

interface TemplateText {
  content: string;
  properties: NoteProperty[];
  canvas?: Canvas | null;
}

const VARIABLE = /\{\{\s*(title|date|time)\s*(?::([^{}\n]+))?\}\}/gi;
// Words between [ and ] stay as they are.
const DATE_PART = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D|HH|H|mm/g;

export function formatMoment({ day, time: clock }: LocalMoment, format: string) {
  const date = new Date(`${day}T${clock}:00Z`);
  const named = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
  const parts: Record<string, string> = {
    YYYY: day.slice(0, 4),
    YY: day.slice(2, 4),
    MMMM: named({ month: "long" }),
    MMM: named({ month: "short" }),
    MM: day.slice(5, 7),
    M: String(date.getUTCMonth() + 1),
    dddd: named({ weekday: "long" }),
    ddd: named({ weekday: "short" }),
    DD: day.slice(8, 10),
    D: String(date.getUTCDate()),
    HH: clock.slice(0, 2),
    H: String(date.getUTCHours()),
    mm: clock.slice(3, 5),
  };
  return format.replace(DATE_PART, (part, words?: string) => words ?? parts[part] ?? part);
}

function fillWords(text: string, words: TemplateWords) {
  return text.replace(VARIABLE, (_, name: string, format?: string) => {
    const kind = name.toLowerCase();
    if (kind === "title") {
      return words.title;
    }
    if (format) {
      return formatMoment(words, format.trim());
    }
    if (kind === "date") {
      return words.day;
    }
    return words.time;
  });
}

function fillProperty(property: NoteProperty, words: TemplateWords): NoteProperty {
  if (property.type === "text") {
    return { ...property, value: fillWords(property.value, words).slice(0, PROPERTY_TEXT_MAX) };
  }
  if (property.type === "list") {
    return {
      ...property,
      value: property.value.map((item) => fillWords(item, words).slice(0, 200)),
    };
  }
  return property;
}

// What a note made from a template starts with.
export function fillTemplate({ content, properties, canvas }: TemplateText, words: TemplateWords) {
  return {
    content: fillWords(content, words),
    properties: properties.map((property) => fillProperty(property, words)),
    canvas: (canvas && changeCanvasText(canvas, (text) => fillWords(text, words))) ?? null,
  };
}

// Adds the properties a note doesn't have yet; what it has keeps its value, and tags add up.
export function joinProperties(own: NoteProperty[], added: NoteProperty[]): NoteProperty[] {
  const taken = new Set(own.map(({ name }) => name.toLowerCase()));
  const missing = added.filter(({ name }) => !taken.has(name.toLowerCase()));
  const tags = uniqueTags([...propertyTags(own), ...propertyTags(added)]).slice(0, 100);
  const joined = [...own, ...missing].slice(0, PROPERTIES_MAX).map((property) => {
    if (property.type !== "tags") {
      return property;
    }
    return { type: "tags" as const, name: TAGS, value: tags } satisfies NoteProperty;
  });
  return notePropertiesSchema.parse(joined);
}
