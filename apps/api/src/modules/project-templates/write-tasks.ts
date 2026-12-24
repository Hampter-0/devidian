import {
  eq,
  project,
  task,
  taskAssignee,
  taskAttachment,
  taskCollaborator,
  taskDependency,
  taskFieldValue,
  taskLabel,
} from "@devidian/db";
import {
  CARD_IMAGE_MODES,
  fillVariables,
  shiftDay,
  TASK_TITLE_MAX,
  withAttachmentIds,
} from "@devidian/shared";
import { numberProjectTasks } from "../fields/field-numbers.js";
import type { Building } from "./build-project.js";
import { newValue } from "./field-values.js";
import { inBatches } from "./in-batches.js";
import type { TemplateTask } from "./template-content.js";

const dayOn = (startDate: string, days: number | null) => {
  if (days === null) {
    return null;
  }
  return shiftDay(startDate, days);
};

function cardImageOf({ cardImage }: TemplateTask, ids: Map<string, string>) {
  if (CARD_IMAGE_MODES.some((mode) => mode === cardImage)) {
    return cardImage;
  }
  return ids.get(cardImage) ?? "board";
}

function taskRows(building: Building, sectionIds: string[]) {
  const { content, projectId, actorId, ids, words } = building;
  // Without the gaps that deleted tasks left.
  const numbers = content.tasks.map(({ number }) => number).sort((a, b) => a - b);
  const rows = content.tasks.map((source, index) => ({
    id: ids.get(source.id),
    projectId,
    number: numbers.indexOf(source.number) + 1,
    sectionId: sectionIds[source.section ?? -1] ?? null,
    parentId: ids.get(source.parentId ?? "") ?? null,
    title: fillVariables(source.title, words).slice(0, TASK_TITLE_MAX),
    description: withAttachmentIds(fillVariables(source.description, words), ids),
    position: index + 1,
    startDate: dayOn(words.startDate, source.startDay),
    dueDate: dayOn(words.startDate, source.dueDay),
    startTime: source.startTime,
    dueTime: source.dueTime,
    repeat: source.repeat,
    type: source.type,
    cardImage: cardImageOf(source, ids),
    priority: source.priority,
    estimate: source.estimate,
    createdById: actorId,
  }));
  // A subtask needs its task to be there.
  return [...rows.filter((row) => !row.parentId), ...rows.filter((row) => row.parentId)];
}

function fileRows({ content, files, ids, actorId }: Building) {
  return content.tasks.flatMap((source) =>
    source.files.flatMap(({ id, place }) => {
      const file = files.find(({ sourceId }) => sourceId === id);
      if (!file) {
        return [];
      }
      const { fileId, name } = file;
      const taskId = ids.get(source.id) ?? "";
      return [{ id: ids.get(id), taskId, fileId, name, place, authorId: actorId }];
    }),
  );
}

function valueRows(building: Building) {
  const { content, ids } = building;
  return content.tasks.flatMap((source) =>
    source.fields.flatMap(({ fieldId, value: before }) => {
      const field = content.fields.find(({ id }) => id === fieldId);
      const value = field && newValue(field, before, building);
      if (value === undefined || value === null) {
        return [];
      }
      return [{ taskId: ids.get(source.id) ?? "", fieldId: ids.get(fieldId) ?? "", value }];
    }),
  );
}

// `labels` gives the new label for a name.
export async function writeTasks(
  building: Building,
  sectionIds: string[],
  labels: Map<string, string>,
) {
  const { tx, projectId, content, ids, people } = building;
  if (content.tasks.length === 0) {
    return;
  }
  for (const { id, files } of content.tasks) {
    ids.set(id, crypto.randomUUID());
    files.forEach((file) => ids.set(file.id, crypto.randomUUID()));
  }
  await inBatches(taskRows(building, sectionIds), (rows) => tx.insert(task).values(rows));
  await tx
    .update(project)
    .set({ taskCounter: content.tasks.length })
    .where(eq(project.id, projectId));

  const links = content.tasks.map((source) => ({ ...source, taskId: ids.get(source.id) ?? "" }));
  const labelled = links.flatMap(({ taskId, labels: names }) =>
    names.flatMap((name) => labels.get(name) ?? []).map((labelId) => ({ taskId, labelId })),
  );
  // Only who can see the new project.
  const assigned = links.flatMap(({ taskId, assigneeIds }) =>
    assigneeIds.filter((id) => people.has(id)).map((userId) => ({ taskId, userId })),
  );
  const waits = content.waits.map(({ blockingId, blockedId }) => ({
    blockingId: ids.get(blockingId) ?? "",
    blockedId: ids.get(blockedId) ?? "",
  }));
  const start = Date.now();
  await inBatches(labelled, (rows) => tx.insert(taskLabel).values(rows));
  await inBatches(assigned, (rows) =>
    tx
      .insert(taskAssignee)
      .values(rows.map((row, index) => ({ ...row, createdAt: new Date(start + index) }))),
  );
  await inBatches(assigned, (rows) =>
    tx.insert(taskCollaborator).values(rows.map((row) => ({ ...row, grantsAccess: false }))),
  );
  await inBatches(waits, (rows) => tx.insert(taskDependency).values(rows));
  await inBatches(fileRows(building), (rows) => tx.insert(taskAttachment).values(rows));
  await inBatches(valueRows(building), (rows) => tx.insert(taskFieldValue).values(rows));
  for (const { id } of content.fields.filter(({ type }) => type === "id")) {
    await numberProjectTasks(tx, projectId, ids.get(id) ?? "");
  }
}
