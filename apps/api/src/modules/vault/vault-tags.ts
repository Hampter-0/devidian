import { tagsOf, type KnownProperty } from "@devidian/shared";
import type { TaggedNote } from "./tags.repository.js";

// The tags of these notes by note, and what their properties are called.
export function tagsAndNames(notes: TaggedNote[]) {
  const known = new Map<string, KnownProperty>();
  for (const { name, type } of notes.flatMap(({ properties }) => properties)) {
    if (type !== "tags" && !known.has(name.toLowerCase())) {
      known.set(name.toLowerCase(), { name, type });
    }
  }
  return {
    tagsById: new Map(
      notes.map(({ id, content, properties }) => [id, tagsOf(content, properties)]),
    ),
    properties: [...known.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}
