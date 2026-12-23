const BEFORE = 40;
const LENGTH = 160;

// One line without the marks of markdown, for a list of notes.
function plain(markdown: string) {
  return markdown
    .replace(/^\|[\s|:-]+\|$/gm, "")
    .replace(/^\|.*\|$/gm, (row) => row.replace(/(?<!\\)\|/g, " "))
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\\([^\p{L}\p{N}\s])/gu, "$1")
    .replace(/^[ \t]*(?:#{1,6}|[-+*>]|\d+\.)\s+(?:\[[ xX]\]\s+)?/gm, "")
    .replace(/\*\*|~~|==|`/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// The words around the first place where `found` is, or the start of the text.
export function excerptAround(markdown: string, found: string) {
  const text = plain(markdown);
  const at = text.toLowerCase().indexOf(found.toLowerCase());
  const start = Math.max(0, at - BEFORE);
  let excerpt = text.slice(start, start + LENGTH);
  if (start > 0) {
    excerpt = `…${excerpt}`;
  }
  if (start + LENGTH < text.length) {
    excerpt = `${excerpt}…`;
  }
  return excerpt;
}
