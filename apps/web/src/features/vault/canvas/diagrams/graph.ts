import type { CanvasDiagram } from "@devidian/shared";
import { readConnections, type Connection, type Connector, type NamedEnd } from "./connections.js";
import { readLegend, type Legend } from "./legend.js";
import { colorNamed, lookOf, pixelsNamed, type Look } from "./looks.js";
import {
  readCode,
  splitAt,
  withProps,
  type Problem,
  type Props,
  type Statement,
} from "./read-code.js";
import { defaultsOf, readSetting, type Settings } from "./settings.js";

export interface GraphPart {
  key: string;
  look: Look;
  // As they are written, from which the look is made.
  props: Props;
  parent?: string;
  // Of a part of a process: activity, event or gateway.
  type: string;
  isGroup: boolean;
}

export interface GraphLine {
  id: string;
  // The line of the code it is on.
  at: number;
  from: string;
  to: string;
  label: string;
  connector: Connector;
  color?: Look["color"];
  // Of the words, when it has a size of its own.
  pixels?: number;
  style: Settings["connectorStyle"];
  wrap: boolean;
}

export interface Graph {
  parts: GraphPart[];
  lines: GraphLine[];
  settings: Settings;
  legend?: Legend;
  problems: Problem[];
}

const STYLES = ["elbow", "straight", "arc"] as const;

// Reads diagrams of things in groups with lines between them.
export function readGraph(code: string, diagram: CanvasDiagram): Graph {
  const { statements, problems } = readCode(code);
  const settings = defaultsOf(diagram);
  const parts = new Map<string, GraphPart>();
  // Things that were only named in a line so far, which can still be described.
  const implied = new Set<string>();
  const lines: GraphLine[] = [];
  let legend: Legend | undefined;

  function define(name: string, props: Props, more: { isGroup: boolean; parent?: string }) {
    parts.set(name, {
      key: name,
      look: lookOf(name, props, settings),
      props,
      type: props.type ?? "activity",
      ...more,
    });
    implied.delete(name);
  }

  function describe(name: string, props: Props, line: number, isGroup: boolean, parent?: string) {
    if (parts.has(name) && !implied.has(name)) {
      problems.push({ line, text: `${name} is there twice. Give one another name and a label.` });
      return;
    }
    const known = parts.get(name);
    if (known && Object.keys(props).length === 0) {
      // What was said about it in a line still counts.
      parts.set(name, { ...known, isGroup, parent });
      implied.delete(name);
      return;
    }
    define(name, props, { isGroup, parent });
  }

  function mention({ name, props }: NamedEnd, parent?: string) {
    const known = parts.get(name);
    if (!known) {
      define(name, props, { isGroup: false, parent });
      implied.add(name);
      return;
    }
    if (Object.keys(props).length > 0) {
      const { isGroup, parent: before } = known;
      define(name, props, { isGroup, parent: before });
    }
  }

  function connect(connection: Connection, at: number, parent?: string) {
    const { from, to, connector, label, props } = connection;
    if (!from.name || !to.name) {
      return;
    }
    mention(from, parent);
    mention(to, parent);
    lines.push({
      id: `${String(lines.length)}:${from.name}>${to.name}`,
      at,
      from: from.name,
      to: to.name,
      label: label.replaceAll("\\n", "\n"),
      connector,
      color: colorNamed(props.color),
      pixels: pixelsNamed(props.textsize),
      style: STYLES.find((style) => style === props.connectorstyle) ?? settings.connectorStyle,
      wrap: (props.wrap ?? settings.wrap) !== "off",
    });
  }

  function readAll(all: Statement[], parent?: string) {
    for (const statement of all) {
      readOne(statement, parent);
    }
  }

  function readOne(statement: Statement, parent?: string) {
    const { text, body, line } = statement;
    legend = readLegend(statement, problems) ?? legend;
    if (readSetting(statement, diagram, settings, problems) || isLegend(statement)) {
      return;
    }
    if (body) {
      const { name, props } = withProps(text);
      if (!name) {
        problems.push({ line, text: "This group needs a name before the {" });
        return;
      }
      describe(name, props, line, true, parent);
      readAll(body, name);
      return;
    }
    const connections = readConnections(text);
    if (!connections) {
      readParts(statement, parent);
      return;
    }
    if (connections.some(({ from, to }) => !from.name || !to.name)) {
      problems.push({ line, text: "A line needs a name on both sides" });
    }
    connections.forEach((connection) => {
      connect(connection, line, parent);
    });
  }

  function readParts({ text, line }: Statement, parent?: string) {
    for (const part of splitAt(text, ",")) {
      const { name, props } = withProps(part);
      if (name) {
        describe(name, props, line, false, parent);
      }
    }
  }

  readAll(statements);
  if (diagram === "process") {
    const groups = new Set(
      [...parts.values()].filter((part) => part.isGroup).map(({ key }) => key),
    );
    for (const { from, to, at } of lines.filter(
      (line) => groups.has(line.from) || groups.has(line.to),
    )) {
      const text = `Draw the line between two steps. ${from} > ${to} goes to a pool or lane.`;
      problems.push({ line: at, text });
    }
  }
  return { parts: [...parts.values()], lines, settings, legend, problems };
}

function isLegend({ text, body }: Statement) {
  return body !== undefined && /^legend\b/i.test(text);
}
