import { pollInEmbed } from "./polls.js";

// A [[Note]] in markdown, also as [[Note|other words]] or [[Note#Heading]]. The writer of rich text
// can put a backslash before a bracket. Code is matched first, as brackets in it are just code.
const LINK = /```[\s\S]*?(?:```|$)|`[^`\n]+`|\\?\[\\?\[([^[\]\n]+?)\\?\]\\?\]/g;

const TARGET_END = /\\?[|#]/;

function unescaped(text: string) {
  return text.replace(/\\([^\p{L}\p{N}\s])/gu, "$1");
}

function targetOf(inside: string) {
  const end = inside.search(TARGET_END);
  if (end === -1) {
    return { target: unescaped(inside).trim(), rest: "" };
  }
  return { target: unescaped(inside.slice(0, end)).trim(), rest: inside.slice(end) };
}

export interface NoteTarget {
  title: string;
  // The part of the note it is about; empty for all of it.
  heading: string;
  // What it is called here instead of its title.
  words: string;
}

// Takes apart what is between the brackets of a link.
export function noteTarget(inside: string): NoteTarget {
  const { target, rest } = targetOf(inside);
  const [, heading = "", words = ""] = /^(?:\\?#(.*?))?(?:\\?\|(.*))?$/.exec(rest) ?? [];
  return { title: target, heading: unescaped(heading).trim(), words: unescaped(words).trim() };
}

export function sameTitle(one: string, other: string) {
  return one.toLowerCase() === other.toLowerCase();
}

export interface NoteLink {
  // The title of the note it goes to.
  target: string;
  from: number;
  to: number;
}

export function noteLinks(text: string): NoteLink[] {
  return [...text.matchAll(LINK)].flatMap((match) => {
    const target = match[1] && targetOf(match[1]).target;
    if (!target || pollInEmbed(target)) {
      return [];
    }
    return [{ target, from: match.index, to: match.index + match[0].length }];
  });
}

export function linksTo(markdown: string, title: string) {
  return noteLinks(markdown).some(({ target }) => sameTitle(target, title));
}

// Points the links to a note at its new title; other words and headings stay.
export function renameLinks(markdown: string, title: string, next: string) {
  return markdown.replace(LINK, (link, inside: string | undefined) => {
    if (!inside) {
      return link;
    }
    const { target, rest } = targetOf(inside);
    if (!sameTitle(target, title)) {
      return link;
    }
    return `[[${next}${rest}]]`;
  });
}
