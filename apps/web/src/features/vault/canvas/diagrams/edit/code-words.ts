import { splitAt, type Props } from "../read-code.js";
import { SETTINGS_OF } from "../settings.js";

export type PropChanges = Record<string, string | undefined>;

const WORDS = new Set(
  ["title", "legend", ...Object.values(SETTINGS_OF).flat()].map((word) => word.toLowerCase()),
);

const quoted = (text: string) => `"${text.replaceAll('"', "'")}"`;
const oneLine = (text: string) => text.trim().replaceAll("\n", "\\n");

// Properties are read without looking at capitals, but are written like the settings.
const CASED = new Map(
  Object.values(SETTINGS_OF)
    .flat()
    .map((name) => [name.toLowerCase(), name as string]),
);

// A name that would be read as something else goes between quotes.
export function nameWords(name: string) {
  const text = oneLine(name);
  const first = text.split(" ", 1)[0]?.toLowerCase() ?? "";
  if (/[<>,[\]{}":]|\/\/|(^|\s)--?(\s|$)/.test(text) || WORDS.has(first)) {
    return quoted(text);
  }
  return text;
}

export function labelWords(label: string) {
  const text = oneLine(label);
  if (/[[\]{}"]|\/\//.test(text)) {
    return quoted(text);
  }
  return text;
}

function valueWords(value: string) {
  const text = oneLine(value);
  if (/[,[\]"]/.test(text)) {
    return quoted(text);
  }
  return text;
}

// The properties as they are written, with some changed. An undefined one goes away.
export function propWords(written: string, changes: PropChanges) {
  const left = new Map(Object.entries(changes));
  const parts: string[] = [];
  for (const part of splitAt(written.trim().slice(1, -1), ",")) {
    const key = splitAt(part, ":")[0]?.trim() ?? "";
    const change = [...left.keys()].find((name) => name.toLowerCase() === key.toLowerCase());
    if (change === undefined) {
      parts.push(part.trim());
      continue;
    }
    const value = left.get(change);
    left.delete(change);
    if (value !== undefined) {
      parts.push(`${key}: ${valueWords(value)}`);
    }
  }
  for (const [key, value] of left) {
    if (value !== undefined) {
      parts.push(`${CASED.get(key) ?? key}: ${valueWords(value)}`);
    }
  }
  const known = parts.filter((part) => part !== "");
  if (known.length === 0) {
    return "";
  }
  return `[${known.join(", ")}]`;
}

export function partWords(name: string, props: Props | PropChanges = {}) {
  return `${nameWords(name)} ${propWords("", props)}`.trim();
}

// A name nobody has yet: Process, Process_1, Process_2.
export function freeName(wanted: string, taken: Iterable<string>) {
  const names = new Set(taken);
  if (!names.has(wanted)) {
    return wanted;
  }
  const base = wanted.replace(/_\d+$/, "");
  let count = 1;
  while (names.has(`${base}_${String(count)}`)) {
    count += 1;
  }
  return `${base}_${String(count)}`;
}
