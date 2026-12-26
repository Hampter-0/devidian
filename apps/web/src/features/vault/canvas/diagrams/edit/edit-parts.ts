import type { Props } from "../read-code.js";
import { readGraph } from "../graph.js";
import { withChanges, without, withParts, type CodeChange, type CodeOf } from "./code-changes.js";
import { definitionOf, mapCode, wholeOf } from "./code-map.js";
import { freeName, nameWords, partWords, propWords, type PropChanges } from "./code-words.js";
import { withoutLines, withoutLinesOf } from "./edit-lines.js";

export interface NewPart {
  name: string;
  props?: Props;
  group?: boolean;
}

export const namesIn = ({ code, diagram }: CodeOf) =>
  readGraph(code, diagram).parts.map(({ key }) => key);

export function withPart(source: CodeOf, part: NewPart, parent?: string) {
  const { code, diagram } = source;
  const name = freeName(part.name, namesIn(source));
  let words = partWords(name, part.props);
  if (part.group) {
    words += " {\n}";
  }
  return { name, code: withParts(code, mapCode(code, diagram), words, parent) };
}

// Something that is only named in a line gets a place of its own to say how it looks.
function described(source: CodeOf, name: string) {
  const { code, diagram } = source;
  const map = mapCode(code, diagram);
  if (definitionOf(map, name)) {
    return code;
  }
  const parent = map.names.find((each) => each.name === name)?.parent;
  return withParts(code, map, nameWords(name), parent);
}

export function withProps(source: CodeOf, names: string[], changes: PropChanges) {
  const { diagram } = source;
  let { code } = source;
  for (const name of names) {
    code = described({ code, diagram }, name);
    const span = definitionOf(mapCode(code, diagram), name);
    if (span) {
      const written = code.slice(span.nameTo, span.to);
      const words = `${code.slice(span.from, span.nameTo)} ${propWords(written, changes)}`;
      code = withChanges(code, [{ from: span.from, to: span.to, text: words.trim() }]);
    }
  }
  return code;
}

// Writes another name everywhere. A name that someone else has becomes a label.
export function withName(source: CodeOf, name: string, wanted: string) {
  const { code, diagram } = source;
  const next = wanted.trim();
  const { names } = mapCode(code, diagram);
  const own = names.filter((each) => each.name === name);
  if (!next || next === name) {
    return { name, code: withProps(source, [name], { label: undefined }) };
  }
  const labelled = own.some(({ props }) => props.label !== undefined);
  if (labelled || next.includes("\n") || names.some((each) => each.name === next)) {
    return { name, code: withProps(source, [name], { label: next }) };
  }
  const changes = own.map(({ from, nameTo }) => ({ from, to: nameTo, text: nameWords(next) }));
  return { name: next, code: withChanges(code, changes) };
}

// With everything in the groups among them.
export function keysWithin({ code, diagram }: CodeOf, keys: string[]) {
  const { parts } = readGraph(code, diagram);
  const all = new Set(keys);
  // A group is read before what is in it.
  for (const { key, parent } of parts) {
    if (parent !== undefined && all.has(parent)) {
      all.add(key);
    }
  }
  return all;
}

// What was only named in lines that are gone now is still there.
function withKept(source: CodeOf, code: string, gone: Set<string>) {
  const { diagram } = source;
  const map = mapCode(source.code, diagram);
  let next = code;
  const left = new Set(namesIn({ code, diagram }));
  for (const { key, parent } of readGraph(source.code, diagram).parts) {
    if (!left.has(key) && !gone.has(key)) {
      const words = partWords(key, definitionOf(map, key)?.props);
      next = withParts(next, mapCode(next, diagram), words, parent);
    }
  }
  return next;
}

// A name in a list goes with the comma next to it.
function outOfList(code: string, change: CodeChange): CodeChange {
  const after = /^\s*,\s*/.exec(code.slice(change.to))?.[0];
  if (after) {
    return { ...change, to: change.to + after.length };
  }
  const before = /,\s*$/.exec(code.slice(0, change.from))?.[0] ?? "";
  return { ...change, from: change.from - before.length };
}

// Takes out where they are described, and leaves the lines between them.
export function withoutDescribed({ code, diagram }: CodeOf, gone: Set<string>) {
  const spans = mapCode(code, diagram).names.filter(
    ({ name, parent, kind }) =>
      kind !== "end" && gone.has(name) && !(parent !== undefined && gone.has(parent)),
  );
  let next = code;
  // From the back, so that the places before it stay right.
  for (const span of spans.toReversed()) {
    const { from, to } = wholeOf(span);
    const change = without(next, { from, to });
    if (change.from === from && change.to === to) {
      next = withChanges(next, [outOfList(next, change)]);
    } else {
      next = withChanges(next, [change]);
    }
  }
  return next;
}

export function withoutParts(source: CodeOf, keys: string[], lines: string[] = []) {
  const { diagram } = source;
  const gone = keysWithin(source, keys);
  let code = withoutLinesOf(source, lines);
  code = withoutLines({ code, diagram }, ({ from, to }) => gone.has(from) || gone.has(to));
  return withKept(source, withoutDescribed({ code, diagram }, gone), gone);
}

// Changes places with the group before or after it.
export function withGroupMoved({ code, diagram }: CodeOf, name: string, by: 1 | -1) {
  const { names } = mapCode(code, diagram);
  const group = names.find((each) => each.kind === "group" && each.name === name);
  const others = names.filter(({ kind, parent }) => kind === "group" && parent === group?.parent);
  const other = others[others.findIndex((each) => each === group) + by];
  if (!group || !other) {
    return code;
  }
  const [a, b] = [wholeOf(group), wholeOf(other)];
  return withChanges(code, [
    { ...a, text: code.slice(b.from, b.to) },
    { ...b, text: code.slice(a.from, a.to) },
  ]);
}
