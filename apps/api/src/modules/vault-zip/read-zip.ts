import { unzipSync } from "fflate";
import type { Readable } from "node:stream";
import { FileTooLargeError } from "../../uploads/file-storage.js";

const ENTRIES_MAX = 20_000;
const AT_ONCE = 32 * 1024 * 1024;

export class NotAZipError extends Error {}

export interface PackedFile {
  // As it is in the zip.
  name: string;
  size: number;
}

export async function readAll(content: Readable, maxBytes: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of content) {
    size += (chunk as Buffer).length;
    if (size > maxBytes) {
      throw new FileTooLargeError();
    }
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

// The files in a zip, without unpacking anything yet.
export function filesInZip(zip: Uint8Array): PackedFile[] {
  const files: PackedFile[] = [];
  try {
    unzipSync(zip, {
      filter: ({ name, originalSize }) => {
        if (!name.endsWith("/")) {
          files.push({ name, size: originalSize });
        }
        return false;
      },
    });
  } catch {
    throw new NotAZipError();
  }
  if (files.length > ENTRIES_MAX) {
    throw new NotAZipError();
  }
  return files;
}

// Unpacks these a few at a time. No file gets bigger than the zip says it is.
export function* unpack(zip: Uint8Array, wanted: PackedFile[]): Generator<[string, Uint8Array]> {
  let batch = new Set<string>();
  let size = 0;
  function* flush() {
    const names = batch;
    batch = new Set();
    size = 0;
    if (names.size > 0) {
      yield* Object.entries(unzipSync(zip, { filter: ({ name }) => names.has(name) }));
    }
  }
  for (const file of wanted) {
    if (size + file.size > AT_ONCE) {
      yield* flush();
    }
    batch.add(file.name);
    size += file.size;
  }
  yield* flush();
}
