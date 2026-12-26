import type { Connection, Connector } from "../connections.js";
import type { GraphLine } from "../graph.js";
import { indentAt, withChanges, without, withLast, type CodeOf } from "./code-changes.js";
import { mapCode } from "./code-map.js";
import { labelWords, nameWords, partWords, propWords, type PropChanges } from "./code-words.js";

export interface LineChanges {
  label?: string;
  connector?: Partial<Connector>;
  props?: PropChanges;
}

export function connectorWords({ start, end, dashed }: Connector) {
  let middle = "";
  if (dashed) {
    middle = "--";
  }
  if (!start && !end && !dashed) {
    middle = "-";
  }
  let words = middle;
  if (start) {
    words = `<${words}`;
  }
  if (end) {
    words = `${words}>`;
  }
  return words;
}

function lineWords({ from, to, connector, label, props }: Connection) {
  const ends = [from, to].map((end) => partWords(end.name, end.props));
  const words = [labelWords(label), propWords("", props)].filter((part) => part !== "").join(" ");
  const line = ends.join(` ${connectorWords(connector)} `);
  if (!words) {
    return line;
  }
  return `${line}: ${words}`;
}

// The number of a line in the diagram, which its name starts with.
const orderOf = (id: GraphLine["id"]) => Number(id.split(":", 1)[0]);

// Writes the lines again of which some change. What was one line of code may become more.
function rewritten(
  { code, diagram }: CodeOf,
  change: (line: Connection, order: number) => Connection[],
) {
  const changes = mapCode(code, diagram).links.flatMap((link) => {
    const { from, to, connections, before } = link;
    const next = connections.map((line, index) => change(line, before + index));
    if (next.every(([line, ...more], index) => line === connections[index] && more.length === 0)) {
      return [];
    }
    const lines = next.flat().map(lineWords);
    if (lines.length === 0) {
      return [without(code, link)];
    }
    return [{ from, to, text: lines.join(`\n${indentAt(code, from)}`) }];
  });
  return withChanges(code, changes);
}

export function withLineChanged(source: CodeOf, ids: string[], changes: LineChanges) {
  const orders = new Set(ids.map(orderOf));
  return rewritten(source, (line, order) => {
    if (!orders.has(order)) {
      return [line];
    }
    const { label = line.label, connector, props = {} } = changes;
    const known: PropChanges = { ...line.props };
    for (const [key, value] of Object.entries(props)) {
      known[key.toLowerCase()] = value;
    }
    const next: Connection["props"] = {};
    for (const [key, value] of Object.entries(known)) {
      if (value !== undefined) {
        next[key] = value;
      }
    }
    return [{ ...line, label, connector: { ...line.connector, ...connector }, props: next }];
  });
}

export function withoutLines(
  source: CodeOf,
  isGone: (line: { from: string; to: string; order: number }) => boolean,
) {
  const code = rewritten(source, (line, order) => {
    if (isGone({ from: line.from.name, to: line.to.name, order })) {
      return [];
    }
    return [line];
  });
  if (code === source.code) {
    return code;
  }
  return code.trimEnd();
}

export const withoutLinesOf = (source: CodeOf, ids: string[]) => {
  const orders = new Set(ids.map(orderOf));
  return withoutLines(source, ({ order }) => orders.has(order));
};

export function withLineBetween(code: string, from: string, to: string) {
  const line = `${nameWords(from)} > ${nameWords(to)}`;
  const last = code.trimEnd().split("\n").at(-1) ?? "";
  if (/^\s*}/.test(last) || !/[<>]|\s-/.test(last)) {
    // Lines stand apart from what they are between.
    return withLast(code, `\n${line}`);
  }
  return withLast(code, line);
}
