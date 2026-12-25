import {
  canvasSchema,
  fieldSchema,
  notePropertiesSchema,
  repeatSchema,
  taskPrioritySchema,
  taskTypeSchema,
  templatePartSchema,
  vaultSettingsSchema,
  type TemplatePart,
} from "@devidian/shared";
import { z } from "zod";

// In days from the first day any task had.
const day = z.number().int().nullable();

const templateTaskSchema = z.object({
  id: z.string(),
  parentId: z.string().nullable(),
  // The place of its section in the list of sections.
  section: z.number().int().nullable(),
  title: z.string(),
  description: z.string(),
  type: taskTypeSchema,
  priority: taskPrioritySchema,
  estimate: z.number().nullable(),
  startDay: day,
  dueDay: day,
  startTime: z.string().nullable(),
  dueTime: z.string().nullable(),
  repeat: repeatSchema.nullable(),
  cardImage: z.string(),
  // By name, as a project has each one once.
  labels: z.array(z.string()),
  assigneeIds: z.array(z.string()),
  // Dates as days too.
  fields: z.array(z.object({ fieldId: z.string(), value: z.unknown() })),
  files: z.array(z.object({ id: z.string(), place: z.enum(["task", "inline"]) })),
});

const templateNoteSchema = z.object({
  id: z.string(),
  folderId: z.string().nullable(),
  title: z.string(),
  content: z.string(),
  properties: notePropertiesSchema,
  // Templates from before there were canvases go without.
  canvas: canvasSchema.nullable().default(null),
});

// One that comes back. It starts again when the new project does, for as many days.
const templateMeetingSchema = z.object({
  title: z.string(),
  description: z.string(),
  location: z.string(),
  startTime: z.string(),
  minutes: z.number().int(),
  timezone: z.string(),
  repeat: repeatSchema,
  days: z.number().int().nullable(),
  everyone: z.boolean(),
  personIds: z.array(z.string()),
  teamIds: z.array(z.string()),
});

// Everything has the id it had in the project, until a new project gives it one of its own.
export const templateContentSchema = z.object({
  color: z.string(),
  cardImages: z.boolean(),
  parts: z.array(templatePartSchema),
  sections: z.array(z.string()),
  labels: z.array(z.object({ name: z.string(), color: z.string() })),
  fields: z.array(fieldSchema),
  // In the order they are shown, with the number each had.
  tasks: z.array(templateTaskSchema.extend({ number: z.number().int() })),
  waits: z.array(z.object({ blockingId: z.string(), blockedId: z.string() })),
  folders: z.array(z.object({ id: z.string(), parentId: z.string().nullable(), name: z.string() })),
  notes: z.array(templateNoteSchema),
  settings: vaultSettingsSchema,
  // Templates from before there were meetings go without.
  meetings: z.array(templateMeetingSchema).default([]),
});

export type TemplateContent = z.infer<typeof templateContentSchema>;
export type TemplateTask = TemplateContent["tasks"][number];

export interface TemplateFile {
  sourceId: string;
  fileId: string;
  name: string;
}

export interface Snapshot {
  content: TemplateContent;
  files: TemplateFile[];
  // The date its days count from, when it was just read from a project.
  firstDay?: string;
}

export function emptyContent(
  look: Pick<TemplateContent, "color" | "cardImages">,
  parts: TemplatePart[],
): TemplateContent {
  return {
    ...look,
    parts,
    sections: [],
    labels: [],
    fields: [],
    tasks: [],
    waits: [],
    folders: [],
    notes: [],
    meetings: [],
    settings: { templatesFolderId: null, dailyFolderId: null, dailyTemplateId: null },
  };
}
