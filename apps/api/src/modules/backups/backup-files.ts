import { copyFile, link, mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

async function namesIn(folder: string) {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  return entries.filter((entry) => entry.isFile()).map(({ name }) => name);
}

const sizeOf = (path: string) =>
  stat(path).then(
    ({ size }) => size,
    () => undefined,
  );

// Leaves out one that was deleted in the meantime.
async function copyOne(from: string, to: string, earlier: string | undefined) {
  const size = await sizeOf(from);
  if (size === undefined || (await sizeOf(to)) === size) {
    return;
  }
  if (earlier && (await sizeOf(earlier)) === size) {
    try {
      await link(earlier, to);
      return;
    } catch {
      // Not every disk can share files, so then it is a copy.
    }
  }
  try {
    await copyFile(from, to);
  } catch (error) {
    if ((await sizeOf(from)) !== undefined) {
      throw error;
    }
  }
}

// Copies a folder of files. One that the backup before has too is shared with it instead, so it
// takes no extra room. Files never change after they are written; another size means that one was
// cut short.
export async function copyFiles(from: string, to: string, before: string | undefined) {
  await mkdir(to, { recursive: true });
  for (const name of await namesIn(from)) {
    await copyOne(join(from, name), join(to, name), before && join(before, name));
  }
}

export async function bytesIn(folder: string): Promise<number> {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  let total = 0;
  for (const entry of entries) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      total += await bytesIn(path);
      continue;
    }
    total += (await sizeOf(path)) ?? 0;
  }
  return total;
}
