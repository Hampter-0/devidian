import {
  and,
  asc,
  chatFile,
  chatMessage,
  chatReaction,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNull,
  or,
  poll,
  sql,
  type Database,
  type SQL,
} from "@devidian/db";
import type { ChatPageQuery, NewPoll } from "@devidian/shared";
import { insertPoll } from "../polls/polls.repository.js";
import { withParts, type StoredMessage } from "./chat-message-rows.js";

export interface MessagePlace {
  id: string;
  roomId: string;
  authorId: string | null;
  parentId: string | null;
  text: string;
  taskId: string | null;
}

interface NewMessage {
  roomId: string;
  authorId: string;
  text: string;
  parentId?: string | undefined;
}

export interface MessagesPage {
  messages: StoredMessage[];
  older: boolean;
  newer: boolean;
}

export interface ChatMessagesRepository {
  page: (roomId: string, query: ChatPageQuery) => Promise<MessagesPage>;
  // A message and everything under it.
  thread: (roomId: string, id: string) => Promise<StoredMessage[]>;
  search: (roomIds: string[], text: string, limit: number) => Promise<StoredMessage[]>;
  find: (id: string) => Promise<MessagePlace | undefined>;
  // Undefined when there would be nothing in it.
  add: (message: NewMessage, fileIds: string[], asked?: NewPoll) => Promise<string | undefined>;
  // Adds the new files. False when nothing would be left of it.
  edit: (message: MessagePlace, text: string, fileIds: string[]) => Promise<boolean>;
  // Gives the files that went with it.
  remove: (id: string) => Promise<string[]>;
  react: (id: string, userId: string, emoji: string, on: boolean) => Promise<void>;
  // False when there is a task already.
  linkTask: (id: string, taskId: string) => Promise<boolean>;
  // Who wrote in a thread.
  writers: (parentId: string) => Promise<string[]>;
}

const oldestFirst = [asc(chatMessage.createdAt), asc(chatMessage.id)];
const newestFirst = [desc(chatMessage.createdAt), desc(chatMessage.id)];

function compared(sign: "<" | "<=" | ">" | ">=", id: string) {
  return sql`(${chatMessage.createdAt}, ${chatMessage.id}) ${sql.raw(sign)} (
    select at.created_at, at.id from ${chatMessage} at where at.id = ${id}
  )`;
}

export function createChatMessagesRepository(db: Database): ChatMessagesRepository {
  // A deleted message only shows for the replies under it.
  function isShown() {
    const replies = db
      .select({ one: sql`1` })
      .from(sql`${chatMessage} reply`)
      .where(sql`reply.parent_id = ${chatMessage.id} and reply.deleted_at is null`);
    return or(isNull(chatMessage.deletedAt), exists(replies));
  }

  function select(where: SQL | undefined, order: SQL[], limit: number) {
    return db
      .select()
      .from(chatMessage)
      .where(where)
      .orderBy(...order)
      .limit(limit);
  }

  async function side(roomId: string, where: SQL | undefined, order: SQL[], limit: number) {
    const inChannel = and(eq(chatMessage.roomId, roomId), isNull(chatMessage.parentId), isShown());
    const rows = await select(and(inChannel, where), order, limit + 1);
    return { rows: rows.slice(0, limit), more: rows.length > limit };
  }

  const claimFiles = (tx: Pick<Database, "update">, message: MessagePlace, fileIds: string[]) =>
    tx
      .update(chatFile)
      .set({ messageId: message.id })
      .where(
        and(
          inArray(chatFile.id, fileIds),
          eq(chatFile.roomId, message.roomId),
          sql`${chatFile.authorId} = ${message.authorId}`,
          isNull(chatFile.messageId),
        ),
      )
      .returning({ id: chatFile.id });

  return {
    page: async (roomId, { before, after, from, around, limit }) => {
      if (around) {
        const half = Math.ceil(limit / 2);
        const [earlier, later] = await Promise.all([
          side(roomId, compared("<", around), newestFirst, half),
          side(roomId, compared(">=", around), oldestFirst, half),
        ]);
        const rows = [...earlier.rows.reverse(), ...later.rows];
        return {
          messages: await withParts(db, rows),
          older: earlier.more,
          newer: later.more,
        };
      }
      if (after) {
        const { rows, more } = await side(roomId, compared(">", after), oldestFirst, limit);
        return { messages: await withParts(db, rows), older: true, newer: more };
      }
      let where: SQL | undefined;
      if (before) {
        where = compared("<", before);
      }
      if (from) {
        where = compared(">=", from);
      }
      const { rows, more } = await side(roomId, where, newestFirst, limit);
      let older = more;
      if (from && !more) {
        older = (await side(roomId, compared("<", from), newestFirst, 1)).rows.length > 0;
      }
      return {
        messages: await withParts(db, rows.reverse()),
        older,
        newer: before !== undefined,
      };
    },
    thread: async (roomId, id) => {
      const rows = await select(
        and(
          eq(chatMessage.roomId, roomId),
          or(
            and(eq(chatMessage.id, id), isNull(chatMessage.parentId)),
            and(eq(chatMessage.parentId, id), isNull(chatMessage.deletedAt)),
          ),
        ),
        oldestFirst,
        10_000,
      );
      return withParts(db, rows);
    },
    search: async (roomIds, text, limit) => {
      if (roomIds.length === 0) {
        return [];
      }
      const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
      const inFiles = db
        .select({ one: sql`1` })
        .from(chatFile)
        .where(and(eq(chatFile.messageId, chatMessage.id), ilike(chatFile.name, pattern)));
      const inPoll = db
        .select({ one: sql`1` })
        .from(poll)
        .where(and(eq(poll.chatMessageId, chatMessage.id), ilike(poll.question, pattern)));
      const rows = await select(
        and(
          inArray(chatMessage.roomId, roomIds),
          isNull(chatMessage.deletedAt),
          or(ilike(chatMessage.text, pattern), exists(inFiles), exists(inPoll)),
        ),
        newestFirst,
        limit,
      );
      return withParts(db, rows);
    },
    find: async (id) => {
      const [row] = await select(
        and(eq(chatMessage.id, id), isNull(chatMessage.deletedAt)),
        oldestFirst,
        1,
      );
      return row;
    },
    add: (message, fileIds, asked) =>
      db.transaction(async (tx) => {
        const [made] = await tx.insert(chatMessage).values(message).returning();
        if (!made) {
          throw new Error("Could not add the message");
        }
        const files = await claimFiles(tx, made, fileIds);
        if (message.text === "" && files.length === 0 && !asked) {
          await tx.delete(chatMessage).where(eq(chatMessage.id, made.id));
          return undefined;
        }
        if (asked) {
          await insertPoll(tx, { chatMessageId: made.id }, asked, message.authorId);
        }
        return made.id;
      }),
    edit: async (message, text, fileIds) => {
      const added = await claimFiles(db, message, fileIds);
      const files = await db
        .select({ id: chatFile.id })
        .from(chatFile)
        .where(eq(chatFile.messageId, message.id));
      const polls = await db
        .select({ id: poll.id })
        .from(poll)
        .where(eq(poll.chatMessageId, message.id));
      if (text === "" && files.length + polls.length === 0) {
        return false;
      }
      if (text !== message.text || added.length > 0) {
        await db
          .update(chatMessage)
          .set({ text, editedAt: new Date() })
          .where(eq(chatMessage.id, message.id));
      }
      return true;
    },
    remove: (id) =>
      db.transaction(async (tx) => {
        await tx
          .update(chatMessage)
          .set({ deletedAt: new Date(), text: "", taskId: null })
          .where(eq(chatMessage.id, id));
        await tx.delete(poll).where(eq(poll.chatMessageId, id));
        await tx.delete(chatReaction).where(eq(chatReaction.messageId, id));
        const files = await tx
          .delete(chatFile)
          .where(eq(chatFile.messageId, id))
          .returning({ fileId: chatFile.fileId });
        return files.map(({ fileId }) => fileId);
      }),
    react: async (messageId, userId, emoji, on) => {
      if (on) {
        await db.insert(chatReaction).values({ messageId, userId, emoji }).onConflictDoNothing();
        return;
      }
      await db
        .delete(chatReaction)
        .where(
          and(
            eq(chatReaction.messageId, messageId),
            eq(chatReaction.userId, userId),
            eq(chatReaction.emoji, emoji),
          ),
        );
    },
    linkTask: async (id, taskId) => {
      const rows = await db
        .update(chatMessage)
        .set({ taskId })
        .where(and(eq(chatMessage.id, id), isNull(chatMessage.taskId)))
        .returning({ id: chatMessage.id });
      return rows.length > 0;
    },
    writers: async (parentId) => {
      const rows = await db
        .selectDistinct({ authorId: chatMessage.authorId })
        .from(chatMessage)
        .where(or(eq(chatMessage.id, parentId), eq(chatMessage.parentId, parentId)));
      return rows.flatMap(({ authorId }) => authorId ?? []);
    },
  };
}
