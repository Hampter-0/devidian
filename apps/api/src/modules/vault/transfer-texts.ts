import { NOTE_TITLE_MAX, noteLinks, renameLinks, sameTitle } from "@devidian/shared";

interface Text {
  id: string;
  title: string;
  content: string;
}

// A vault has each title once, so a note whose title is taken there gets a number. The links between
// the notes that go along follow.
export function textsFor(notes: Text[], titlesThere: string[]) {
  const taken = new Set([...titlesThere, ...notes.map(({ title }) => title)].map(lower));
  const there = new Set(titlesThere.map(lower));
  const renamed: { from: string; to: string }[] = [];
  for (const { title } of notes) {
    if (there.has(lower(title))) {
      const to = freeTitle(title, taken);
      taken.add(lower(to));
      renamed.push({ from: title, to });
    }
  }
  return new Map(
    notes.map(({ id, title, content }) => {
      const next = renamed.find(({ from }) => from === title)?.to ?? title;
      return [id, { title: next, content: withNewLinks(content, renamed) }];
    }),
  );
}

const lower = (title: string) => title.toLowerCase();

function freeTitle(title: string, taken: Set<string>) {
  let number = 2;
  let free = title;
  while (taken.has(lower(free))) {
    const end = ` ${String(number)}`;
    free = `${title.slice(0, NOTE_TITLE_MAX - end.length)}${end}`;
    number += 1;
  }
  return free;
}

function withNewLinks(content: string, renamed: { from: string; to: string }[]) {
  const targets = noteLinks(content).map(({ target }) => target);
  return renamed
    .filter(({ from }) => targets.some((target) => sameTitle(target, from)))
    .reduce((text, { from, to }) => renameLinks(text, from, to), content);
}
