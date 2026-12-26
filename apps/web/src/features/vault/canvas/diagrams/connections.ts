import { masked, plain, splitAt, withProps, type Props } from "./read-code.js";

export interface Connector {
  start: boolean;
  end: boolean;
  dashed: boolean;
}

export interface NamedEnd {
  name: string;
  props: Props;
}

export interface Connection {
  from: NamedEnd;
  to: NamedEnd;
  connector: Connector;
  label: string;
  props: Props;
}

// Names can have a dash in them, so a line needs room around it.
export const CONNECTOR = /<-->|<--|-->|<>|<|>|(?<=\s)--?(?=\s)/g;

export function connectorOf(text: string): Connector {
  return { start: text.startsWith("<"), end: text.endsWith(">"), dashed: text.includes("--") };
}

// Reads A > B, C: label [color: blue]. Anything else gives nothing.
export function readConnections(text: string): Connection[] | undefined {
  const mask = masked(text);
  const first = mask.search(CONNECTOR);
  if (first < 0) {
    return undefined;
  }
  const colon = mask.indexOf(":", first);
  let head = text;
  let tail = "";
  if (colon >= 0) {
    head = text.slice(0, colon);
    tail = text.slice(colon + 1);
  }
  const ends: NamedEnd[][] = [];
  const connectors: Connector[] = [];
  let from = 0;
  const endsIn = (part: string) => splitAt(part, ",").map(withProps);
  for (const { 0: found, index } of masked(head).matchAll(CONNECTOR)) {
    ends.push(endsIn(head.slice(from, index)));
    connectors.push(connectorOf(found));
    from = index + found.length;
  }
  ends.push(endsIn(head.slice(from)));
  const { name: label, props } = withProps(tail);
  return connectors.flatMap((connector, index) => {
    const targets = ends[index + 1] ?? [];
    return (ends[index] ?? []).flatMap((source) =>
      targets.map((to) => ({ from: source, to, connector, label: plain(label), props })),
    );
  });
}
