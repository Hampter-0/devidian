import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SAFE_NAME = /^[0-9a-f-]{36}\.(png|jpg|webp|svg)$/;

export interface ImageStorage {
  save: (file: Buffer, extension: string) => Promise<string>;
  read: (name: string) => Promise<Buffer | undefined>;
  remove: (name: string) => Promise<void>;
}

export function createImageStorage(dataDir: string): ImageStorage {
  const folder = join(dataDir, "uploads");

  return {
    save: async (file, extension) => {
      await mkdir(folder, { recursive: true });
      // A new name per upload lets browsers cache images forever.
      const name = `${randomUUID()}.${extension}`;
      await writeFile(join(folder, name), file);
      return name;
    },
    read: async (name) => {
      if (!SAFE_NAME.test(name)) {
        return undefined;
      }
      return readFile(join(folder, name)).catch(() => undefined);
    },
    remove: async (name) => {
      if (SAFE_NAME.test(name)) {
        await rm(join(folder, name), { force: true });
      }
    },
  };
}
