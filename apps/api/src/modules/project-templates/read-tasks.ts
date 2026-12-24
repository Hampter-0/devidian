import {
  asc,
  eq,
  inArray,
  label,
  task,
  taskAssignee,
  taskAttachment,
  taskDependency,
  taskFieldValue,
  taskLabel,
} from "@devidian/db";
import {
  attachmentIdsIn,
  daysBetween,
  repeatSchema,
  type Field,
  type TemplatePart,
} from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import type { TemplateFile, TemplateTask } from "./template-content.js";

type TaskRow = typeof task.$inferSelect;
type FileRow = typeof taskAttachment.$inferSelect;

export interface TaskSource {
  projectId: string;
  sectionIds: string[];
  fields: Field[];
  parts: TemplatePart[];
}

interface Links {
  labels: { taskId: string; name: string }[];
  assignees: { taskId: string; userId: string }[];
  values: { taskId: string; fieldId: string; value: unknown }[];
  files: FileRow[];
  waits: { blockingId: string; blockedId: string }[];
}

const NO_LINKS: Links = { labels: [], assignees: [], values: [], files: [], waits: [] };

async function linksOf(tx: Writer, projectId: string): Promise<Links> {
  const ids = tx.select({ id: task.id }).from(task).where(eq(task.projectId, projectId));
  return {
    labels: await tx
      .select({ taskId: taskLabel.taskId, name: label.name })
      .from(taskLabel)
      .innerJoin(label, eq(label.id, taskLabel.labelId))
      .where(inArray(taskLabel.taskId, ids)),
    assignees: await tx
      .select({ taskId: taskAssignee.taskId, userId: taskAssignee.userId })
      .from(taskAssignee)
      .where(inArray(taskAssignee.taskId, ids))
      .orderBy(asc(taskAssignee.createdAt)),
    values: await tx.select().from(taskFieldValue).where(inArray(taskFieldValue.taskId, ids)),
    files: await tx.select().from(taskAttachment).where(inArray(taskAttachment.taskId, ids)),
    waits: await tx.select().from(taskDependency).where(inArray(taskDependency.blockedId, ids)),
  };
}

type OwnFile = Pick<FileRow, "id" | "fileId" | "name"> & { place: "task" | "inline" };

// The files in its list and the images in its description, not those in comments.
function filesOf({ id, description }: TaskRow, files: FileRow[]) {
  const inText = attachmentIdsIn(description);
  return files
    .filter(({ taskId }) => taskId === id)
    .flatMap((file): OwnFile[] => {
      if (file.place === "task") {
        return [{ ...file, place: "task" as const }];
      }
      if (inText.includes(file.id)) {
        return [{ ...file, place: "inline" as const }];
      }
      return [];
    });
}

// A date in a field only counts when no task has one of its own.
function firstDate(rows: TaskRow[], values: Links["values"], fields: Field[]) {
  const [first] = rows.flatMap((row) => [row.startDate ?? [], row.dueDate ?? []].flat()).sort();
  const dates = new Set(fields.filter(({ type }) => type === "date").map(({ id }) => id));
  const [inField] = values
    .flatMap(({ fieldId, value }) => {
      if (!dates.has(fieldId) || typeof value !== "string") {
        return [];
      }
      return [value];
    })
    .sort();
  return first ?? inField;
}

function dayFrom(first: string | undefined, date: string | null) {
  if (first === undefined || date === null) {
    return null;
  }
  return daysBetween(first, date);
}

function valuesOf(row: TaskRow, values: Links["values"], source: TaskSource, first?: string) {
  const { fields, parts } = source;
  return values
    .filter(({ taskId }) => taskId === row.id)
    .flatMap(({ fieldId, value }) => {
      const type = fields.find(({ id }) => id === fieldId)?.type;
      // A new project hands out its own numbers, and its timers start at nothing.
      if (!type || type === "id" || type === "timer") {
        return [];
      }
      if (type === "people" && !parts.includes("assignees")) {
        return [];
      }
      if (type !== "date") {
        return [{ fieldId, value }];
      }
      const day = typeof value === "string" && dayFrom(first, value);
      if (typeof day !== "number") {
        return [];
      }
      return [{ fieldId, value: day }];
    });
}

function sectionOf({ sectionId }: TaskRow, sectionIds: string[]) {
  const index = sectionIds.indexOf(sectionId ?? "");
  if (index === -1) {
    return null;
  }
  return index;
}

// The own tasks of a project, finished ones too: in a new project they are all still to do.
export async function readTasks(tx: Writer, source: TaskSource) {
  const rows = await tx
    .select()
    .from(task)
    .where(eq(task.projectId, source.projectId))
    .orderBy(asc(task.position));
  let links = NO_LINKS;
  if (rows.length > 0) {
    links = await linksOf(tx, source.projectId);
  }
  let first: string | undefined;
  if (source.parts.includes("dates")) {
    first = firstDate(rows, links.values, source.fields);
  }
  const files: TemplateFile[] = [];
  const tasks = rows.map((row): TemplateTask => {
    const own = filesOf(row, links.files);
    files.push(...own.map(({ id, fileId, name }) => ({ sourceId: id, fileId, name })));
    const dates = { startTime: row.startTime, dueTime: row.dueTime, repeat: null };
    return {
      ...row,
      ...dates,
      ...(first === undefined && { startTime: null, dueTime: null }),
      ...(first !== undefined && { repeat: repeatSchema.nullable().parse(row.repeat) }),
      section: sectionOf(row, source.sectionIds),
      startDay: dayFrom(first, row.startDate),
      dueDay: dayFrom(first, row.dueDate),
      labels: links.labels.filter(({ taskId }) => taskId === row.id).map(({ name }) => name),
      assigneeIds: links.assignees
        .filter(({ taskId }) => taskId === row.id && source.parts.includes("assignees"))
        .map(({ userId }) => userId),
      fields: valuesOf(row, links.values, source, first),
      files: own.map(({ id, place }) => ({ id, place })),
    };
  });
  const ids = new Set(rows.map(({ id }) => id));
  const waits = links.waits.filter(({ blockingId }) => ids.has(blockingId));
  return { tasks, waits, files, first };
}
