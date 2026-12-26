import type { CanvasDiagram } from "@devidian/shared";
import type { Span } from "../read-code.js";
import { wholeOf, type CodeMap, type NameSpan } from "./code-map.js";

export interface CodeChange extends Span {
  text: string;
}

export interface CodeOf {
  code: string;
  diagram: CanvasDiagram;
}

export function withChanges(code: string, changes: CodeChange[]) {
  return changes
    .toSorted((a, b) => b.from - a.from || b.to - a.to)
    .reduce((text, { from, to, text: next }) => text.slice(0, from) + next + text.slice(to), code);
}

export const indented = (text: string, by: string) =>
  text
    .split("\n")
    .map((line) => {
      if (!line) {
        return line;
      }
      return by + line;
    })
    .join("\n");

export function indentAt(code: string, at: number) {
  const line = code.slice(code.lastIndexOf("\n", at - 1) + 1, at);
  return /^\s*/.exec(line)?.[0] ?? "";
}

// Takes something out, and its whole line when nothing else is on it.
export function without(code: string, { from, to }: Span): CodeChange {
  const start = code.lastIndexOf("\n", from - 1) + 1;
  let end = code.indexOf("\n", to);
  if (end < 0) {
    end = code.length;
  }
  if (code.slice(start, from).trim() !== "" || code.slice(to, end).trim() !== "") {
    return { from, to, text: "" };
  }
  if (end < code.length) {
    return { from: start, to: end + 1, text: "" };
  }
  return { from: Math.max(0, start - 1), to: end, text: "" };
}

function intoGroup(code: string, { from, body }: NameSpan, text: string): CodeChange {
  const at = body?.to ?? code.length;
  const outer = indentAt(code, from);
  const inner = indented(text, `${outer}  `);
  // Not the spaces before the brace, which stay in front of it.
  const last = (body?.from ?? 0) + code.slice(body?.from, at).trimEnd().length;
  return { from: last, to: at, text: `\n${inner}\n${outer}` };
}

// Puts things last in their group, or after everything else that is described.
export function withParts(code: string, { names, links }: CodeMap, text: string, parent?: string) {
  const group = names.find(({ kind, name }) => kind === "group" && name === parent);
  if (group) {
    return withChanges(code, [intoGroup(code, group, text)]);
  }
  const last = names.findLast(({ kind, parent: outer }) => kind !== "end" && !outer);
  if (last) {
    const { to } = wholeOf(last);
    const end = Math.max(to, lineEnd(code, to));
    return withChanges(code, [{ from: end, to: end, text: `\n${text}` }]);
  }
  const [first] = links;
  if (first) {
    const at = code.lastIndexOf("\n", first.from - 1) + 1;
    return withChanges(code, [{ from: at, to: at, text: `${text}\n\n` }]);
  }
  return withLast(code, text);
}

export function lineEnd(code: string, at: number) {
  const end = code.indexOf("\n", at);
  if (end < 0) {
    return code.length;
  }
  return end;
}

export function withLast(code: string, text: string) {
  const before = code.trimEnd();
  if (!before) {
    return text;
  }
  return `${before}\n${text}`;
}
