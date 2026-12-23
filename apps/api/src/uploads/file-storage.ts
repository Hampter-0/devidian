import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export class FileTooLargeError extends Error {}

export interface ByteRange {
  start: number;
  // The last byte, itself included.
  end: number;
}

// Files by id, written and read as streams so a large one never sits in memory.
export interface FileStorage {
  // Gives the size; leaves nothing behind when it fails.
  save: (id: string, content: Readable, maxBytes: number) => Promise<number>;
  read: (id: string, range?: ByteRange) => Readable;
  remove: (id: string) => Promise<void>;
}

export function createFileStorage(dataDir: string): FileStorage {
  const folder = join(dataDir, "files");
  const remove = (id: string) => rm(join(folder, id), { force: true });

  return {
    save: async (id, content, maxBytes) => {
      await mkdir(folder, { recursive: true });
      let size = 0;
      const counter = new Transform({
        transform: (chunk: Buffer, _encoding, next) => {
          size += chunk.length;
          if (size > maxBytes) {
            next(new FileTooLargeError());
            return;
          }
          next(null, chunk);
        },
      });
      try {
        await pipeline(content, counter, createWriteStream(join(folder, id)));
      } catch (error) {
        await remove(id);
        throw error;
      }
      return size;
    },
    read: (id, range) => createReadStream(join(folder, id), range),
    remove,
  };
}
