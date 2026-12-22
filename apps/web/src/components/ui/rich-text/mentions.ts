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
