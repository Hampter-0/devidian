import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { bytesIn, copyFiles } from "./backup-files.js";
import type { PgTools } from "./pg-tools.js";

const NAME = /^devidian-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})Z$/;
const UNFINISHED = ".unfinished";
const DUMP = "database.dump";
const ABOUT = "backup.json";
const FAILURE = "last-failure.json";
// Everything in the data folder that people put there.
export const DATA_FOLDERS = ["files", "uploads"];

const aboutSchema = z.object({
  version: z.literal(1),
  madeAt: z.iso.datetime(),
  bytes: z.number(),
});
const failureSchema = z.object({ failedAt: z.iso.datetime() });

export interface Backup {
  name: string;
  madeAt: Date;
  bytes: number;
}

export interface BackupStore {
  // The newest first; what wasn't finished is left out.
  list: () => Promise<Backup[]>;
  make: (now: Date) => Promise<Backup>;
  // Keeps the newest ones, and clears what was never finished.
  prune: (kept: number) => Promise<void>;
  // Puts the files back; the database goes first.
  restore: (name: string) => Promise<void>;
  failedAt: () => Promise<Date | undefined>;
  setFailed: (at: Date | undefined) => Promise<void>;
}

interface StoreParts {
  dataDir: string;
  backupDir: string;
  tools: Pick<PgTools, "dump" | "restore">;
}

export function createBackupStore({ dataDir, backupDir, tools }: StoreParts): BackupStore {
  async function read(name: string): Promise<Backup | undefined> {
    const text = await readFile(join(backupDir, name, ABOUT), "utf8").catch(() => undefined);
    if (!text) {
      return undefined;
    }
    const { madeAt, bytes } = aboutSchema.parse(JSON.parse(text));
    return { name, madeAt: new Date(madeAt), bytes };
  }

  async function list() {
    const names = (await readdir(backupDir).catch(() => [])).filter((name) => NAME.test(name));
    const found = await Promise.all(names.sort().reverse().map(read));
    return found.flatMap((backup) => backup ?? []);
  }

  async function copyData(folder: string, before: string | undefined) {
    for (const name of DATA_FOLDERS) {
      const earlier = before && join(before, name);
      await copyFiles(join(dataDir, name), join(folder, name), earlier);
    }
  }

  return {
    list,
    make: async (now) => {
      const madeAt = new Date(Math.floor(now.getTime() / 1000) * 1000);
      const name = `devidian-${madeAt.toISOString().slice(0, 19).replaceAll(":", "-")}Z`;
      const [last] = await list();
      const before = last && join(backupDir, last.name);
      const folder = join(backupDir, `${name}${UNFINISHED}`);
      await rm(folder, { recursive: true, force: true });
      await mkdir(folder, { recursive: true });
      // Files before and after the database: one that is added or deleted while this runs is
      // still there for whatever the database says.
      await copyData(folder, before);
      await tools.dump(join(folder, DUMP));
      await copyData(folder, before);
      const bytes = await bytesIn(folder);
      const about = { version: 1, madeAt: madeAt.toISOString(), bytes };
      await writeFile(join(folder, ABOUT), JSON.stringify(about, null, 2));
      await rename(folder, join(backupDir, name));
      return { name, madeAt, bytes };
    },
    prune: async (kept) => {
      const names = await readdir(backupDir).catch(() => []);
      const old = (await list()).slice(kept).map(({ name }) => name);
      const unfinished = names.filter(
        (name) => name.endsWith(UNFINISHED) && NAME.test(name.slice(0, -UNFINISHED.length)),
      );
      for (const name of [...old, ...unfinished]) {
        await rm(join(backupDir, name), { recursive: true, force: true });
      }
    },
    restore: async (name) => {
      const folder = join(backupDir, name);
      await tools.restore(join(folder, DUMP));
      for (const part of DATA_FOLDERS) {
        await copyFiles(join(folder, part), join(dataDir, part), undefined);
      }
    },
    failedAt: async () => {
      const text = await readFile(join(backupDir, FAILURE), "utf8").catch(() => undefined);
      const found = text && failureSchema.safeParse(JSON.parse(text)).data;
      if (!found) {
        return undefined;
      }
      return new Date(found.failedAt);
    },
    setFailed: async (at) => {
      const path = join(backupDir, FAILURE);
      if (!at) {
        await rm(path, { force: true });
        return;
      }
      await mkdir(backupDir, { recursive: true });
      await writeFile(path, JSON.stringify({ failedAt: at.toISOString() }));
    },
  };
}
