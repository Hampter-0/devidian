import { isUnderTag, sameTag, uniqueTags, type Vault } from "@devidian/shared";

type VaultNote = Vault["notes"][number];

export interface TagNode {
  tag: string;
  // The last part of a tag under another.
  name: string;
  depth: number;
  // The notes that have it, or one under it.
  count: number;
}

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// food/seeds also makes food.
function withParents(tag: string) {
  const parts = tag.split("/");
  return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
}

export function notesWithTag(notes: VaultNote[], tag: string) {
  return notes
    .filter(({ tags }) => tags.some((other) => isUnderTag(other, tag)))
    .sort((a, b) => byName.compare(a.title, b.title));
}

export function allTags(notes: VaultNote[]) {
  return uniqueTags(notes.flatMap(({ tags }) => tags)).sort((a, b) => byName.compare(a, b));
}

// Every tag of these notes, with the ones under it right after it.
export function tagNodes(notes: VaultNote[]): TagNode[] {
  return uniqueTags(allTags(notes).flatMap(withParents))
    .map((tag) => ({ tag, parts: tag.split("/") }))
    .sort((a, b) => {
      const at = a.parts.findIndex((part, index) => !sameTag(part, b.parts[index] ?? ""));
      if (at === -1) {
        return a.parts.length - b.parts.length;
      }
      return byName.compare(a.parts[at] ?? "", b.parts[at] ?? "");
    })
    .map(({ tag, parts }) => ({
      tag,
      name: parts.at(-1) ?? tag,
      depth: parts.length - 1,
      count: notesWithTag(notes, tag).length,
    }));
}
