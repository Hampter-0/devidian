import {
  and,
  chatFile,
  eq,
  lt,
  notInArray,
  projectTemplateFile,
  storedFile,
  taskAttachment,
  vaultFile,
  type Database,
  type SQL,
} from "@devidian/db";
import type { Readable } from "node:stream";
import type { FileStorage } from "./file-storage.js";

type Which = { id: string } | { before: Date };

// Files on disk together with what the database knows of them.
export interface StoredFiles {
  maxBytes: number;
  // Gives its id. Throws a FileTooLargeError for one over the limit.
  store: (content: Readable) => Promise<string>;
  // Only takes files away that nothing uses.
  discard: (which: Which) => Promise<void>;
}

function chosen(which: Which): SQL {
  if ("id" in which) {
    return eq(storedFile.id, which.id);
  }
  return lt(storedFile.createdAt, which.before);
}

export function createStoredFiles(
  db: Database,
  storage: FileStorage,
  maxBytes: number,
): StoredFiles {
  async function discard(which: Which) {
    const onTasks = db.select({ id: taskAttachment.fileId }).from(taskAttachment);
    const inVaults = db.select({ id: vaultFile.fileId }).from(vaultFile);
    const inTemplates = db.select({ id: projectTemplateFile.fileId }).from(projectTemplateFile);
    const inChats = db.select({ id: chatFile.fileId }).from(chatFile);
    const forgotten = await db
      .delete(storedFile)
      .where(
        and(
          chosen(which),
          notInArray(storedFile.id, onTasks),
          notInArray(storedFile.id, inVaults),
          notInArray(storedFile.id, inTemplates),
          notInArray(storedFile.id, inChats),
        ),
      )
      .returning({ id: storedFile.id });
    for (const { id } of forgotten) {
      await storage.remove(id);
    }
  }

  return {
    maxBytes,
    store: async (content) => {
      const [row] = await db.insert(storedFile).values({}).returning({ id: storedFile.id });
      if (!row) {
        throw new Error("Could not start the file");
      }
      const { id } = row;
      try {
        const size = await storage.save(id, content, maxBytes);
        await db.update(storedFile).set({ size }).where(eq(storedFile.id, id));
      } catch (error) {
        await discard({ id });
        throw error;
      }
      return id;
    },
    discard,
  };
}
