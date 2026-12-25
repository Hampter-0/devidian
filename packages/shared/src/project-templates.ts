import { z } from "zod";
import { noteLinks } from "./note-links.js";
import { formatMoment } from "./note-templates.js";
import { personSchema } from "./people.js";
import { noteTitleFrom } from "./vault.js";

// What a template can take along from a project.
export const TEMPLATE_PARTS = [
  "sections",
  "labels",
  "fields",
  "tasks",
  "dates",
  "assignees",
  "notes",
  "meetings",
] as const;
export const templatePartSchema = z.enum(TEMPLATE_PARTS);

const details = {
  name: z.string().trim().min(1, "Give the template a name").max(80, "Keep it under 80 characters"),
  description: z.string().trim().max(300, "Keep it under 300 characters"),
  // Whether everyone in the workspace can use it, instead of only who made it.
  shared: z.boolean(),
};

const source = {
  projectKey: z.string(),
  parts: z.array(templatePartSchema).min(1, "Pick at least one part"),
};

export const createTemplateSchema = z.object({ ...details, ...source });
export const updateTemplateSchema = z.object(details).partial();
export const refreshTemplateSchema = z.object(source);

export const projectTemplateSchema = z.object({
  id: z.string(),
  ...details,
  color: z.string(),
  parts: z.array(templatePartSchema),
  counts: z.object({
    sections: z.number(),
    labels: z.number(),
    fields: z.number(),
    tasks: z.number(),
    notes: z.number(),
    files: z.number(),
    meetings: z.number(),
  }),
  // Variables in its texts that the app has no value for, as they are written there.
  variables: z.array(z.string()),
  createdBy: personSchema.nullable(),
  updatedAt: z.iso.datetime(),
  canManage: z.boolean(),
});

const VARIABLE_VALUE_MAX = 200;

// How a new project uses a template.
export const useTemplateSchema = z.object({
  id: z.uuid(),
  // The dates of the tasks count from this day.
  startDate: z.iso.date(),
  // By the name of the variable; one without a value stays in the text.
  values: z.record(z.string(), z.string().trim().max(VARIABLE_VALUE_MAX)).default({}),
});

export type TemplatePart = z.infer<typeof templatePartSchema>;
export type ProjectTemplate = z.infer<typeof projectTemplateSchema>;
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type RefreshTemplateInput = z.infer<typeof refreshTemplateSchema>;
export type UseTemplateInput = z.infer<typeof useTemplateSchema>;

export interface ProjectWords {
  project: string;
  key: string;
  startDate: string;
  values: Record<string, string>;
}

// A ${{ }} is left alone, as it means something in the files of other tools. The writer of rich
// text puts a backslash before a _.
const VARIABLE = /(?<!\$)\{\{\s*(\p{L}[\p{L}\p{N} _\\-]{0,59}?)\s*(?::([^{}\n]+))?\}\}/gu;
const FILLED_IN = ["project", "key", "startdate", "start date"];
// Those are for the notes that are made from a note template later on.
const FOR_NOTES = ["title", "date", "time"];

const plainName = (name: string) => name.replace(/\\/g, "").replace(/\s+/g, " ").trim();

function valueOf(name: string, format: string | undefined, words: ProjectWords) {
  const wanted = plainName(name).toLowerCase();
  if (FOR_NOTES.includes(wanted)) {
    return undefined;
  }
  if (wanted === "startdate" || wanted === "start date") {
    return formatMoment({ day: words.startDate, time: "00:00" }, format?.trim() ?? "YYYY-MM-DD");
  }
  if (wanted === "project" || wanted === "key") {
    return words[wanted];
  }
  const named = Object.entries(words.values).find(([key]) => key.toLowerCase() === wanted);
  return named?.[1].trim();
}

// Without words the text stays as it is.
export function fillVariables(
  text: string,
  words: ProjectWords | undefined,
  change = (value: string) => value,
) {
  if (!words) {
    return text;
  }
  return text.replace(VARIABLE, (whole, name: string, format?: string) => {
    const value = valueOf(name, format, words);
    if (!value) {
      return whole;
    }
    return change(value);
  });
}

export function fillTitle(title: string, words: ProjectWords | undefined) {
  return noteTitleFrom(fillVariables(title, words));
}

// A [[link]] gets the words the way the title of the note it goes to gets them.
export function fillMarkdown(markdown: string, words: ProjectWords | undefined) {
  let filled = "";
  let done = 0;
  for (const { from, to } of noteLinks(markdown)) {
    filled += fillVariables(markdown.slice(done, from), words);
    filled += fillVariables(markdown.slice(from, to), words, noteTitleFrom);
    done = to;
  }
  return filled + fillVariables(markdown.slice(done), words);
}

// The variables someone has to give a value, each once.
export function variablesIn(texts: string[]) {
  const found = new Map<string, string>();
  for (const [, name = ""] of texts.flatMap((text) => [...text.matchAll(VARIABLE)])) {
    const shown = plainName(name);
    const key = shown.toLowerCase();
    if (![...FILLED_IN, ...FOR_NOTES].includes(key) && !found.has(key)) {
      found.set(key, shown);
    }
  }
  return [...found.values()];
}
