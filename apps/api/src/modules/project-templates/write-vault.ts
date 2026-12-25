import { eq, note, vault, vaultFile, vaultFolder } from "@devidian/db";
import {
  attachmentIdsIn,
  canvasFileIds,
  changeCanvasText,
  fillMarkdown,
  fillTitle,
  fillVariables,
  NOTE_TITLE_MAX,
  PROPERTY_TEXT_MAX,
  withAttachmentIds,
  type NoteProperty,
  type ProjectWords,
  withCanvasFileIds,
  type Canvas,
} from "@devidian/shared";
import type { Building } from "./build-project.js";
import { inBatches } from "./in-batches.js";

function fillProperty(property: NoteProperty, words?: ProjectWords): NoteProperty {
  if (property.type === "text") {
    return { ...property, value: fillVariables(property.value, words).slice(0, PROPERTY_TEXT_MAX) };
  }
  if (property.type === "list") {
    return {
      ...property,
      value: property.value.map((item) => fillVariables(item, words).slice(0, 200)),
    };
  }
  return property;
}

// Filled in, two titles can be the same; the second one gets a number.
function freeTitle(title: string, taken: Set<string>) {
  let free = title;
  for (let number = 2; taken.has(free.toLowerCase()); number += 1) {
    const end = ` ${String(number)}`;
    free = `${title.slice(0, NOTE_TITLE_MAX - end.length)}${end}`;
  }
  taken.add(free.toLowerCase());
  return free;
}

function fillCanvas(canvas: Canvas | null, { words, ids }: Building) {
  if (!canvas) {
    return null;
  }
  return withCanvasFileIds(
    changeCanvasText(canvas, (text) => fillVariables(text, words)),
    ids,
  );
}

function noteRows(building: Building, vaultId: string) {
  const { content, words, ids, actorId } = building;
  const taken = new Set<string>();
  return content.notes.map((source) => ({
    id: ids.get(source.id),
    vaultId,
    folderId: ids.get(source.folderId ?? "") ?? null,
    title: freeTitle(fillTitle(source.title, words), taken),
    content: withAttachmentIds(fillMarkdown(source.content, words), ids),
    properties: source.properties.map((property) => fillProperty(property, words)),
    canvas: fillCanvas(source.canvas, building),
    createdById: actorId,
    updatedById: actorId,
  }));
}

export async function writeVault(building: Building) {
  const { tx, projectId, content, files, ids, words, actorId } = building;
  const { folders, notes, settings } = content;
  if (folders.length === 0 && notes.length === 0) {
    return;
  }
  const [home] = await tx.insert(vault).values({ projectId }).returning({ id: vault.id });
  const vaultId = home?.id ?? "";
  const shown = new Set(
    notes.flatMap((source) => [
      ...attachmentIdsIn(source.content),
      ...canvasFileIds(source.canvas),
    ]),
  );
  const own = files.filter(({ sourceId }) => shown.has(sourceId));
  [...folders, ...notes].forEach(({ id }) => ids.set(id, crypto.randomUUID()));
  own.forEach(({ sourceId }) => ids.set(sourceId, crypto.randomUUID()));

  if (folders.length > 0) {
    await tx.insert(vaultFolder).values(
      folders.map(({ id, parentId, name }) => ({
        id: ids.get(id),
        vaultId,
        parentId: ids.get(parentId ?? "") ?? null,
        name: fillVariables(name, words).slice(0, NOTE_TITLE_MAX),
      })),
    );
  }
  await inBatches(noteRows(building, vaultId), (rows) => tx.insert(note).values(rows));
  await inBatches(own, (rows) =>
    tx.insert(vaultFile).values(
      rows.map(({ sourceId, fileId, name }) => ({
        id: ids.get(sourceId),
        vaultId,
        fileId,
        name,
        authorId: actorId,
      })),
    ),
  );
  await tx
    .update(vault)
    .set({
      templatesFolderId: ids.get(settings.templatesFolderId ?? "") ?? null,
      dailyFolderId: ids.get(settings.dailyFolderId ?? "") ?? null,
      dailyTemplateId: ids.get(settings.dailyTemplateId ?? "") ?? null,
    })
    .where(eq(vault.id, vaultId));
}
