import type { CanvasDiagram } from "@devidian/shared";
import { CONNECTOR, readConnections, type Connection } from "../connections.js";
import {
  masked,
  propsSpan,
  spansBetween,
  withoutComment,
  withProps,
  type Props,
  type Span,
} from "../read-code.js";
import { defaultsOf, readSetting } from "../settings.js";

// A name in the code, with the properties behind it.
export interface NameSpan extends Span {
  name: string;
  props: Props;
  // Where the name itself ends.
  nameTo: number;
  parent?: string;
  kind: "part" | "group" | "end";
  // Of a group: what is between its braces, and where it is over.
  body?: Span;
}

export interface LinkSpan extends Span {
  parent?: string;
  connections: Connection[];
  // How many lines of the diagram come before the ones in here.
  before: number;
}

export interface CodeMap {
  names: NameSpan[];
  links: LinkSpan[];
}

interface Open {
  group?: NameSpan;
  name?: string;
  // Nothing in here is a part, such as in a legend.
  skipped: boolean;
}

function trimmed(code: string, { from, to }: Span): Span {
  const text = code.slice(from, to);
  const start = from + text.length - text.trimStart().length;
  return { from: start, to: Math.max(start, from + text.trimEnd().length) };
}

function nameIn(code: string, span: Span, kind: NameSpan["kind"], parent?: string): NameSpan {
  const at = trimmed(code, span);
  const text = code.slice(at.from, at.to);
  const nameTo = at.from + text.slice(0, propsSpan(text).from).trimEnd().length;
  return { ...at, ...withProps(text), nameTo, kind, parent };
}

function endSpans(text: string): Span[] {
  const mask = masked(text);
  const first = mask.search(CONNECTOR);
  const colon = mask.indexOf(":", first);
  let head = text;
  if (colon >= 0) {
    head = text.slice(0, colon);
  }
  const spans: Span[] = [];
  let from = 0;
  const add = (to: number) => {
    for (const span of spansBetween(head.slice(from, to), ",")) {
      spans.push({ from: from + span.from, to: from + span.to });
    }
  };
  for (const { 0: found, index } of masked(head).matchAll(CONNECTOR)) {
    add(index);
    from = index + found.length;
  }
  add(head.length);
  return spans;
}

// Where every name and line of a diagram is in its code, in the order in which it is read.
export function mapCode(code: string, diagram: CanvasDiagram): CodeMap {
  const names: NameSpan[] = [];
  const links: LinkSpan[] = [];
  const open: Open[] = [];
  let count = 0;

  function readPiece(span: Span, line: number, brace: string | undefined) {
    const { name: parent, skipped = false } = open.at(-1) ?? {};
    const at = trimmed(code, span);
    const text = code.slice(at.from, at.to);
    if (brace === "{") {
      const group = nameIn(code, at, "group", parent);
      if (skipped || !group.name || /^legend\b/i.test(text)) {
        open.push({ skipped: true });
        return;
      }
      group.body = { from: span.to + 1, to: code.length };
      names.push(group);
      open.push({ group, name: group.name, skipped: false });
      return;
    }
    if (text && !skipped && !readSetting({ text, line }, diagram, defaultsOf(diagram), [])) {
      readWords(at, text, parent);
    }
    const closed = brace === "}" && open.pop();
    if (closed && closed.group) {
      closed.group.body = { from: closed.group.body?.from ?? span.to, to: span.to };
    }
  }

  function readWords(at: Span, text: string, parent: string | undefined) {
    const found = readConnections(text);
    let spans = spansBetween(text, ",");
    let kind: NameSpan["kind"] = "part";
    if (found) {
      const connections = found.filter(({ from, to }) => from.name && to.name);
      links.push({ ...at, parent, connections, before: count });
      count += connections.length;
      spans = endSpans(text);
      kind = "end";
    }
    for (const { from, to } of spans) {
      const name = nameIn(code, { from: at.from + from, to: at.from + to }, kind, parent);
      if (name.name) {
        names.push(name);
      }
    }
  }

  let start = 0;
  code.split("\n").forEach((raw, index) => {
    const text = withoutComment(raw);
    let from = 0;
    for (const { 0: brace, index: at } of masked(text).matchAll(/[{}]/g)) {
      readPiece({ from: start + from, to: start + at }, index + 1, brace);
      from = at + 1;
    }
    readPiece({ from: start + from, to: start + text.length }, index + 1, undefined);
    start += raw.length + 1;
  });
  return { names, links };
}

// The place that says how something looks. What is only named in a line has none of its own.
export function definitionOf({ names }: CodeMap, name: string) {
  const own = names.filter((each) => each.name === name);
  return (
    own.find(({ kind }) => kind !== "end") ??
    own.findLast(({ props }) => Object.keys(props).length > 0)
  );
}

// With the closing brace of a group.
export function wholeOf({ from, to, body }: NameSpan): Span {
  if (!body) {
    return { from, to };
  }
  return { from, to: body.to + 1 };
}
