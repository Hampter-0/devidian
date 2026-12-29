import {
  and,
  asc,
  chatFile,
  chatMessage,
  chatReaction,
  eq,
  inArray,
  isNull,
  storedFile,
  user,
  type Database,
} from "@devidian/db";
import type { ChatFile, ChatMessage, Person } from "@devidian/shared";

type Row = typeof chatMessage.$inferSelect;

export interface StoredMessage extends Omit<ChatMessage, "task" | "poll"> {
  taskId: string | null;
}

const REPLIERS_SHOWN = 3;

async function reactionsOf(db: Database, ids: string[]) {
  const rows = await db
    .select()
    .from(chatReaction)
    .where(inArray(chatReaction.messageId, ids))
    .orderBy(asc(chatReaction.createdAt));
  const byMessage = new Map<string, ChatMessage["reactions"]>();
  for (const { messageId, emoji, userId } of rows) {
    const list = byMessage.get(messageId) ?? [];
    byMessage.set(messageId, list);
    const same = list.find((reaction) => reaction.emoji === emoji);
    if (same) {
      same.userIds.push(userId);
    } else {
      list.push({ emoji, userIds: [userId] });
    }
  }
  return byMessage;
}

async function filesOf(db: Database, ids: string[]) {
  const rows = await db
    .select({ file: chatFile, size: storedFile.size })
    .from(chatFile)
    .innerJoin(storedFile, eq(storedFile.id, chatFile.fileId))
    .where(inArray(chatFile.messageId, ids))
    .orderBy(asc(chatFile.createdAt));
  const byMessage = new Map<string, ChatFile[]>();
  for (const { file, size } of rows) {
    const { id, name, createdAt, messageId } = file;
    const list = byMessage.get(messageId ?? "") ?? [];
    byMessage.set(messageId ?? "", [
      ...list,
      { id, name, size, createdAt: createdAt.toISOString() },
    ]);
  }
  return byMessage;
}

async function repliesTo(db: Database, ids: string[]) {
  const rows = await db
    .select({
      parentId: chatMessage.parentId,
      authorId: chatMessage.authorId,
      createdAt: chatMessage.createdAt,
    })
    .from(chatMessage)
    .where(and(inArray(chatMessage.parentId, ids), isNull(chatMessage.deletedAt)))
    .orderBy(asc(chatMessage.createdAt));
  const byMessage = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.parentId ?? "";
    byMessage.set(key, [...(byMessage.get(key) ?? []), row]);
  }
  return byMessage;
}

async function peopleOf(db: Database, ids: string[]) {
  if (ids.length === 0) {
    return new Map<string, Person>();
  }
  const rows = await db
    .select({ id: user.id, name: user.name, image: user.image })
    .from(user)
    .where(inArray(user.id, ids));
  return new Map(rows.map((row) => [row.id, row]));
}

// Messages with everything that belongs to them, in the same order.
export async function withParts(db: Database, rows: Row[]): Promise<StoredMessage[]> {
  if (rows.length === 0) {
    return [];
  }
  const ids = rows.map(({ id }) => id);
  const [reactions, files, replies] = await Promise.all([
    reactionsOf(db, ids),
    filesOf(db, ids),
    repliesTo(db, ids),
  ]);
  const writers = [...rows, ...[...replies.values()].flat()].flatMap(
    ({ authorId }) => authorId ?? [],
  );
  const people = await peopleOf(db, [...new Set(writers)]);
  return rows.map((row) => {
    const under = replies.get(row.id) ?? [];
    const repliers = [...new Set(under.map(({ authorId }) => authorId ?? ""))];
    return {
      id: row.id,
      roomId: row.roomId,
      author: people.get(row.authorId ?? "") ?? null,
      text: row.text,
      createdAt: row.createdAt.toISOString(),
      editedAt: row.editedAt?.toISOString() ?? null,
      deleted: row.deletedAt !== null,
      parentId: row.parentId,
      reactions: reactions.get(row.id) ?? [],
      files: files.get(row.id) ?? [],
      replies: {
        count: under.length,
        lastAt: under.at(-1)?.createdAt.toISOString() ?? null,
        people: repliers.flatMap((id) => people.get(id) ?? []).slice(0, REPLIERS_SHOWN),
      },
      taskId: row.taskId,
    };
  });
}
