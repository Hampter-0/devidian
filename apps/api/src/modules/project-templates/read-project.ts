import {
  asc,
  customField,
  eq,
  label,
  project,
  projectField,
  section,
  type Database,
} from "@devidian/db";
import type { TemplatePart } from "@devidian/shared";
import { fieldColumns, toFields } from "../fields/field-rows.js";
import type { Writer } from "../tasks/task-numbering.js";
import { readMeetings } from "./template-meetings.js";
import { readTasks } from "./read-tasks.js";
import { readVault } from "./read-vault.js";
import { emptyContent, type Snapshot } from "./template-content.js";

async function fieldsOf(tx: Writer, projectId: string) {
  const rows = await tx
    .select(fieldColumns)
    .from(projectField)
    .innerJoin(customField, eq(customField.id, projectField.fieldId))
    .where(eq(projectField.projectId, projectId))
    .orderBy(asc(projectField.position));
  return toFields(tx, rows);
}

// Takes the chosen parts of a project as they are at this moment.
export function readProject(db: Database, projectId: string, parts: TemplatePart[]) {
  return db.transaction(
    async (tx): Promise<Snapshot> => {
      const [look] = await tx
        .select({ color: project.color, cardImages: project.cardImages })
        .from(project)
        .where(eq(project.id, projectId));
      if (!look) {
        throw new Error("The project is gone");
      }
      const content = emptyContent(look, parts);
      const snapshot: Snapshot = { content, files: [] };
      let sectionIds: string[] = [];
      if (parts.includes("sections")) {
        const rows = await tx
          .select({ id: section.id, name: section.name })
          .from(section)
          .where(eq(section.projectId, projectId))
          .orderBy(asc(section.position));
        sectionIds = rows.map(({ id }) => id);
        content.sections = rows.map(({ name }) => name);
      }
      if (parts.includes("labels")) {
        content.labels = await tx
          .select({ name: label.name, color: label.color })
          .from(label)
          .where(eq(label.projectId, projectId))
          .orderBy(asc(label.createdAt), asc(label.name));
      }
      if (parts.includes("fields")) {
        content.fields = await fieldsOf(tx, projectId);
      }
      if (parts.includes("tasks")) {
        const source = { projectId, sectionIds, fields: content.fields, parts };
        const { tasks, waits, files, first } = await readTasks(tx, source);
        Object.assign(content, { tasks, waits });
        snapshot.files.push(...files);
        snapshot.firstDay = first;
      }
      if (parts.includes("meetings")) {
        content.meetings = await readMeetings(tx, projectId);
      }
      const notes = parts.includes("notes") && (await readVault(tx, projectId));
      if (notes) {
        Object.assign(content, notes.content);
        snapshot.files.push(...notes.files);
      }
      return snapshot;
    },
    // Everything as it was at the same moment.
    { isolationLevel: "repeatable read" },
  );
}
