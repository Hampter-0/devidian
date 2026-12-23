import type { ByteRange } from "./file-storage.js";

// What a player asks for to jump ahead. Undefined means the whole file, null something it
// doesn't have.
export function parseRange(header: string | undefined, size: number): ByteRange | null | undefined {
  const [, from = "", to = ""] = /^bytes=(\d*)-(\d*)$/.exec(header ?? "") ?? [];
  if (from === "" && to === "") {
    return undefined;
  }
  let range = { start: Number(from), end: size - 1 };
  if (from === "") {
    range = { start: Math.max(size - Number(to), 0), end: size - 1 };
  } else if (to !== "") {
    range = { start: Number(from), end: Math.min(Number(to), size - 1) };
  }
  if (range.start > range.end) {
    return null;
  }
  return range;
}
