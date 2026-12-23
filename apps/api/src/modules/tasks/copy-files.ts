import { and, eq, inArray, ne, task, taskAttachment } from "@devidian/db";
import {
  attachmentIdsIn,
  CARD_IMAGE_MODES,
  withAttachmentIds,
  type DuplicatePart,
} from "@devidian/shared";
import type { TaskRow } from "./task-copying.js";
import type { Writer } from "./task-numbering.js";

type FileRow = typeof taskAttachment.$inferSelect;

function cardImageFor(cardImage: string, ids: Map<string, string>) {
  if (CARD_IMAGE_MODES.some((mode) => mode === cardImage)) {
    return cardImage;
  }
  return ids.get(cardImage) ?? "board";
}

async function sourceFiles(tx: Writer, source: TaskRow, include: DuplicatePart[]) {
  const rows: FileRow[] = [];
  if (include.includes("attachments")) {
    const own = and(eq(taskAttachment.taskId, source.id), eq(taskAttachment.place, "task"));
    rows.push(...(await tx.select().from(taskAttachment).where(own)));
  }
  const inText = attachmentIdsIn(source.description);
  if (include.includes("description") && inText.length > 0) {
    // One from another task stays with that task, as not everyone may see it.
    const inline = and(
      eq(taskAttachment.taskId, source.id),
      inArray(taskAttachment.id, inText),
      ne(taskAttachment.place, "task"),
    );
    rows.push(...(await tx.select().from(taskAttachment).where(inline)));
  }
  return rows;
}

// The copy gets entries of its own for the same files on disk.
export async function copyFiles(
  tx: Writer,
  source: TaskRow,
  taskId: string,
  include: DuplicatePart[],
) {
  const ids = new Map<string, string>();
  for (const { fileId, authorId, name, place, createdAt, id } of await sourceFiles(
    tx,
    source,
    include,
  )) {
    const [made] = await tx
      .insert(taskAttachment)
      .values({ taskId, fileId, authorId, name, place, createdAt })
      .returning({ id: taskAttachment.id });
    ids.set(id, made?.id ?? "");
  }
  const changes: Partial<TaskRow> = { cardImage: cardImageFor(source.cardImage, ids) };
  if (include.includes("description")) {
    changes.description = withAttachmentIds(source.description, ids);
  }
  await tx.update(task).set(changes).where(eq(task.id, taskId));
}
