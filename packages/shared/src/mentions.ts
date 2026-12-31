import type { Person } from "./people.js";

// Stands for everyone in a chat among the people a message can name.
export const EVERYONE: Person = { id: "everyone", name: "everyone", image: null };

type Named = Pick<Person, "id" | "name">;

function mentionPattern(people: Named[]) {
  // Longer names first, so "Jane Doe" isn't read as "Jane".
  const names = people
    .map(({ name }) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .sort((a, b) => b.length - a.length);
  return new RegExp(`(@(?:${names.join("|")}))(?![\\p{L}\\d])`, "u");
}

// Text in turns: plain at even places, a mention at odd ones.
export function splitMentions(text: string, people: Named[]) {
  if (people.length === 0) {
    return [text];
  }
  return text.split(mentionPattern(people));
}

export function mentionedIds(text: string, people: Named[]) {
  const mentions = splitMentions(text, people).filter((_, index) => index % 2 === 1);
  return people.filter(({ name }) => mentions.includes(`@${name}`)).map(({ id }) => id);
}
