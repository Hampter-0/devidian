import type { Person } from "@devidian/shared";

// What comes after the @ right before the cursor; a name can hold one space while typing.
export function mentionQuery(text: string, caret: number) {
  return /(?:^|\s)@([^\s@]*(?: [^\s@]+)?)$/.exec(text.slice(0, caret))?.[1];
}

// People with a name, or a part of it, that starts with what you typed.
export function matchingPeople(people: Person[], query: string) {
  const needle = query.toLowerCase();
  return people.filter(({ name }) => {
    const lower = name.toLowerCase();
    return lower.startsWith(needle) || lower.includes(` ${needle}`);
  });
}

function mentionPattern(people: Person[]) {
  // Longer names first, so "Jane Doe" isn't read as "Jane".
  const names = people
    .map(({ name }) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .sort((a, b) => b.length - a.length);
  return new RegExp(`(@(?:${names.join("|")}))(?![\\p{L}\\d])`, "u");
}

// Text in turns: plain at even places, a mention at odd ones.
export function splitMentions(text: string, people: Person[]) {
  if (people.length === 0) {
    return [text];
  }
  return text.split(mentionPattern(people));
}

export function mentionedIds(text: string, people: Person[]) {
  const mentions = splitMentions(text, people).filter((_, index) => index % 2 === 1);
  return people.filter(({ name }) => mentions.includes(`@${name}`)).map(({ id }) => id);
}
