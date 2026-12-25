import type { CanvasColor } from "@devidian/shared";
import { readConnections, type Connector } from "./connections.js";
import { readLegend, type Legend } from "./legend.js";
import { colorNamed, lookOf, type Look } from "./looks.js";
import {
  readCode,
  splitAt,
  withProps,
  type Problem,
  type Props,
  type Statement,
} from "./read-code.js";
import { defaultsOf, readSetting, type Settings } from "./settings.js";

export interface Message {
  kind: "message";
  from: string;
  to: string;
  connector: Connector;
  label: string;
  color?: CanvasColor;
}

export interface SequenceBlock {
  kind: "block";
  type: string;
  label: string;
  icon?: string;
  color?: CanvasColor;
  // Goes on from the block before it, like else after alt.
  follows: boolean;
  steps: Step[];
}

export interface Activation {
  kind: "activate" | "deactivate";
  column: string;
}

export type Step = Message | SequenceBlock | Activation;

export interface SequenceModel {
  columns: { key: string; look: Look }[];
  steps: Step[];
  settings: Settings;
  legend?: Legend;
  problems: Problem[];
}

const FOLLOWS: Record<string, string[]> = { else: ["alt", "else"], and: ["par", "and"] };
const BLOCKS = ["loop", "alt", "opt", "par", "break", ...Object.keys(FOLLOWS)];

export function readSequence(code: string): SequenceModel {
  const { statements, problems } = readCode(code);
  const settings = defaultsOf("sequence");
  const columns = new Map<string, Look>();
  const steps: Step[] = [];
  let order: string[] = [];
  let legend: Legend | undefined;

  function mention(name: string, props: Props = {}) {
    if (!columns.has(name) || Object.keys(props).length > 0) {
      columns.set(name, lookOf(name, props, settings));
    }
  }

  function readBlock({ text, line, body = [] }: Statement, into: Step[]) {
    const { name, props } = withProps(text);
    const type = name.toLowerCase();
    if (!BLOCKS.includes(type)) {
      problems.push({ line, text: `A block is one of ${BLOCKS.join(", ")}` });
      return;
    }
    const before = into.at(-1);
    const follows = FOLLOWS[type] ?? [];
    const goesOn = before?.kind === "block" && follows.includes(before.type);
    if (follows.length > 0 && !goesOn) {
      problems.push({ line, text: `${type} comes right after ${follows[0] ?? ""}` });
    }
    const block: SequenceBlock = {
      kind: "block",
      type,
      label: props.label ?? "",
      icon: props.icon,
      color: colorNamed(props.color),
      follows: goesOn,
      steps: [],
    };
    into.push(block);
    readAll(body, block.steps);
  }

  function readWord(text: string, into: Step[]) {
    const [, word = "", rest = ""] = /^(activate|deactivate|order)\s+(.*)$/i.exec(text) ?? [];
    const kind = word.toLowerCase();
    if (kind === "order") {
      order = splitAt(rest, ",").map((part) => withProps(part).name);
      return true;
    }
    if (kind !== "activate" && kind !== "deactivate") {
      return false;
    }
    const { name } = withProps(rest);
    mention(name);
    into.push({ kind, column: name });
    return true;
  }

  function readOne(statement: Statement, into: Step[]) {
    const { text, body, line } = statement;
    if (readSetting(statement, "sequence", settings, problems)) {
      return;
    }
    const found = readLegend(statement, problems);
    if (found) {
      legend = found;
      return;
    }
    if (body) {
      readBlock(statement, into);
      return;
    }
    const connections = readConnections(text);
    if (!connections) {
      if (!readWord(text, into)) {
        splitAt(text, ",")
          .map(withProps)
          .forEach(({ name, props }) => {
            mention(name, props);
          });
      }
      return;
    }
    for (const { from, to, connector, label, props } of connections) {
      if (!from.name || !to.name) {
        problems.push({ line, text: "A message goes from one column to another" });
        return;
      }
      mention(from.name, from.props);
      mention(to.name, to.props);
      const color = colorNamed(props.color);
      into.push({ kind: "message", from: from.name, to: to.name, connector, label, color });
    }
  }

  function readAll(all: Statement[], into: Step[]) {
    for (const statement of all) {
      readOne(statement, into);
    }
  }

  readAll(statements, steps);
  const keys = [...new Set([...order.filter((name) => columns.has(name)), ...columns.keys()])];
  return {
    columns: keys.flatMap((key) => {
      const look = columns.get(key);
      if (!look) {
        return [];
      }
      return [{ key, look }];
    }),
    steps,
    settings,
    legend,
    problems,
  };
}
