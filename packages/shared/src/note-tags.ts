import { z } from "zod";

const PART = String.raw`(?:[\p{L}\p{N}-]|\\?_)+`;
const NAME = `${PART}(?:/${PART})*`;
// Code is matched first, as a # in it is just code. The writer of rich text can put a backslash
// before a _.
const TAG = new RegExp(`\`\`\`[\\s\\S]*?(?:\`\`\`|$)|\`[^\`\\n]+\`|(^|\\s)#(${NAME})`, "gu");
const WHOLE = new RegExp(`^${NAME}$`, "u");

// Only digits is more likely the number of an issue.
const isName = (name: string) => /[^\d]/.test(name);

export const TAG_MAX = 100;

export const tagSchema = z
  .string()
  .trim()
  .transform((name) => name.replace(/^#/, ""))
  .refine(
    (name) => WHOLE.test(name) && !name.includes("\\") && isName(name) && name.length <= TAG_MAX,
    {
      error: "A tag has letters, digits, - and _ in it, and / for a tag under another",
    },
  );

export const renameTagSchema = z.object({ from: tagSchema, to: tagSchema });

export interface TagPlace {
  tag: string;
  // With the # in front.
  from: number;
  to: number;
}

export function tagPlaces(text: string): TagPlace[] {
  return [...text.matchAll(TAG)].flatMap((match) => {
    const [whole, before = "", name] = match;
    if (!name || !isName(name)) {
      return [];
    }
    const from = match.index + before.length;
    return [{ tag: name.replaceAll("\\", ""), from, to: match.index + whole.length }];
  });
}

export function sameTag(one: string, other: string) {
  return one.toLowerCase() === other.toLowerCase();
}

// Whether a tag is this one or under it: food/seeds is under food.
export function isUnderTag(tag: string, parent: string) {
  return sameTag(tag, parent) || tag.toLowerCase().startsWith(`${parent.toLowerCase()}/`);
}

// Each tag once, however it is written.
export function uniqueTags(tags: string[]) {
  return tags.filter((tag, index) => tags.findIndex((other) => sameTag(other, tag)) === index);
}

export function renamedTag(tag: string, from: string, to: string) {
  if (!isUnderTag(tag, from)) {
    return tag;
  }
  return to + tag.slice(from.length);
}

export function renameTagIn(markdown: string, from: string, to: string) {
  return markdown.replace(TAG, (found: string, before?: string, name?: string) => {
    const tag = name?.replaceAll("\\", "");
    if (!tag || !isName(tag) || !isUnderTag(tag, from)) {
      return found;
    }
    return `${before ?? ""}#${renamedTag(tag, from, to)}`;
  });
}

export type RenameTagInput = z.infer<typeof renameTagSchema>;
