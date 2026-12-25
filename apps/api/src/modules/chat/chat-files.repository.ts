import { and, chatFile, eq, inArray, isNull, lt, storedFile, type Database } from "@devidian/db";

export interface ChatFileRow {
  id: string;
  roomId: string;
  fileId: string;
  messageId: string | null;
  authorId: string | null;
  name: string;
  size: number;
}

type NewChatFile = Pick<ChatFileRow, "roomId" | "fileId" | "name"> & { authorId: string };

export interface ChatFilesRepository {
  add: (file: NewChatFile) => Promise<string>;
  find: (id: string) => Promise<ChatFileRow | undefined>;
  inMessage: (messageId: string) => Promise<ChatFileRow[]>;
  remove: (ids: string[]) => Promise<void>;
  removeUnsent: (before: Date) => Promise<void>;
}

const columns = {
  id: chatFile.id,
  roomId: chatFile.roomId,
  fileId: chatFile.fileId,
  messageId: chatFile.messageId,
  authorId: chatFile.authorId,
  name: chatFile.name,
  size: storedFile.size,
};

export function createChatFilesRepository(db: Database): ChatFilesRepository {
  const select = () =>
    db.select(columns).from(chatFile).innerJoin(storedFile, eq(storedFile.id, chatFile.fileId));

  return {
    add: async (file) => {
      const [row] = await db.insert(chatFile).values(file).returning({ id: chatFile.id });
      if (!row) {
        throw new Error("Could not add the file");
      }
      return row.id;
    },
    find: async (id) => (await select().where(eq(chatFile.id, id)))[0],
    inMessage: (messageId) =>
      select().where(eq(chatFile.messageId, messageId)).orderBy(chatFile.createdAt),
    remove: async (ids) => {
      await db.delete(chatFile).where(inArray(chatFile.id, ids));
    },
    removeUnsent: async (before) => {
      await db
        .delete(chatFile)
        .where(and(isNull(chatFile.messageId), lt(chatFile.createdAt, before)));
    },
  };
}
