import { readGraph } from "../graph.js";
import { indented, withChanges, withLast, withParts, type CodeOf } from "./code-changes.js";
import { definitionOf, mapCode, wholeOf } from "./code-map.js";
import { freeName, nameWords, partWords } from "./code-words.js";
import { withoutLines } from "./edit-lines.js";
import { keysWithin, namesIn, withoutDescribed } from "./edit-parts.js";

const flush = (text: string) => {
  const [first = "", ...rest] = text.split("\n");
  const indents = rest.filter((line) => line.trim() !== "").map((line) => line.search(/\S/));
  const by = Math.min(...indents, Number.MAX_SAFE_INTEGER);
  return [first, ...rest.map((line) => line.slice(by))].join("\n");
};

const outerOf = ({ code, diagram }: CodeOf, all: Set<string>) =>
  readGraph(code, diagram)
    .parts.filter(({ key, parent }) => all.has(key) && !(parent !== undefined && all.has(parent)))
    .map(({ key }) => key);

function described(source: CodeOf, all: Set<string>) {
  const { code, diagram } = source;
  const map = mapCode(code, diagram);
  return outerOf(source, all).map((key) => {
    const span = definitionOf(map, key);
    if (!span?.body) {
      return partWords(key, span?.props);
    }
    const { from, to } = wholeOf(span);
    return flush(code.slice(from, to));
  });
}

// The code of some of the parts only, with the lines between them.
export function codeOf(source: CodeOf, keys: string[]) {
  const all = keysWithin(source, keys);
  const words = described(source, all);
  const own = withoutLines(source, ({ from, to }) => !all.has(from) || !all.has(to));
  // Lines within a group already came along with it.
  const lines = mapCode(own, source.diagram)
    .links.filter(({ parent }) => parent === undefined || !all.has(parent))
    .map(({ from, to }) => own.slice(from, to));
  if (lines.length === 0) {
    return words.join("\n");
  }
  return [...words, "", ...lines].join("\n");
}

// The other code with names that this one doesn't have yet.
function renamed(source: CodeOf, code: string) {
  const { diagram } = source;
  const taken = new Set(namesIn(source));
  const names = new Map<string, string>();
  for (const name of namesIn({ code, diagram })) {
    const free = freeName(name, taken);
    names.set(name, free);
    taken.add(free);
  }
  const changes = mapCode(code, diagram).names.map(({ name, from, nameTo }) => ({
    from,
    to: nameTo,
    text: nameWords(names.get(name) ?? name),
  }));
  return { code: withChanges(code, changes), names };
}

// Adds a piece of code to a diagram. Nothing comes back when there is nothing in it to draw.
export function withCopied(source: CodeOf, piece: string, parent?: string) {
  const { diagram } = source;
  const graph = readGraph(piece, diagram);
  if (graph.parts.length === 0 || graph.problems.length > 0) {
    return undefined;
  }
  const { code: added, names } = renamed(source, piece);
  const { links } = mapCode(added, diagram);
  const loose = links.filter((link) => link.parent === undefined);
  const lines = loose.map(({ from, to }) => added.slice(from, to));
  const rest = withChanges(
    added,
    loose.map(({ from, to }) => ({ from, to, text: "" })),
  );
  const words = rest
    .split("\n")
    .filter((line) => line.trim() !== "")
    .join("\n");
  let { code } = source;
  if (words) {
    code = withParts(code, mapCode(code, diagram), words, parent);
  }
  if (lines.length > 0) {
    code = withLast(code, lines.join("\n"));
  }
  const outer = graph.parts.filter(({ parent: around }) => around === undefined);
  return { code, keys: outer.map(({ key }) => names.get(key) ?? key) };
}

// The group that all of them are in.
export function parentOf({ code, diagram }: CodeOf, keys: string[]) {
  const parents = new Set(
    readGraph(code, diagram)
      .parts.filter(({ key }) => keys.includes(key))
      .map(({ parent }) => parent),
  );
  const [parent] = parents;
  if (parents.size !== 1) {
    return undefined;
  }
  return parent;
}

export function withGroupAround(source: CodeOf, keys: string[]) {
  const { diagram } = source;
  const all = keysWithin(source, keys);
  const name = freeName("Group", namesIn(source));
  const inside = indented(described(source, all).join("\n"), "  ");
  const code = withoutDescribed(source, all);
  const group = `${nameWords(name)} {\n${inside}\n}`;
  return { name, code: withParts(code, mapCode(code, diagram), group, parentOf(source, keys)) };
}
