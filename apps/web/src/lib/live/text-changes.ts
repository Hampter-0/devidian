export interface TextChange {
  at: number;
  removed: number;
  added: string;
}

// The one place where two texts differ.
export function changeBetween(before: string, after: string): TextChange {
  const shortest = Math.min(before.length, after.length);
  let at = 0;
  while (at < shortest && before[at] === after[at]) {
    at += 1;
  }
  let same = 0;
  while (
    same < shortest - at &&
    before[before.length - 1 - same] === after[after.length - 1 - same]
  ) {
    same += 1;
  }
  return {
    at,
    removed: before.length - at - same,
    added: after.slice(at, after.length - same),
  };
}

// Where a cursor belongs after someone else changed the text around it.
export function movedCursor(cursor: number, { at, removed, added }: TextChange) {
  if (cursor <= at) {
    return cursor;
  }
  if (cursor < at + removed) {
    return at + added.length;
  }
  return cursor - removed + added.length;
}
