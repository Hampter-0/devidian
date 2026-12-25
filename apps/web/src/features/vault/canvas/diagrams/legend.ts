import type { CanvasColor, CanvasShape } from "@devidian/shared";
import { connectorOf, type Connector } from "./connections.js";
import { colorNamed, shapeNamed } from "./looks.js";
import { withProps, type Problem, type Statement } from "./read-code.js";

export const LEGEND_PLACES = [
  "top-right",
  "top-left",
  "bottom-left",
  "bottom-right",
  "top",
  "bottom",
  "left",
  "right",
] as const;

export interface LegendItem {
  label: string;
  color?: CanvasColor;
  connector?: Connector;
  icon?: string;
  shape?: CanvasShape;
}

export interface Legend {
  position: (typeof LEGEND_PLACES)[number];
  items: LegendItem[];
}

export function readLegend({ text, body }: Statement, problems: Problem[]): Legend | undefined {
  const { name, props } = withProps(text);
  if (!body || name.toLowerCase() !== "legend" || text.startsWith('"')) {
    return undefined;
  }
  const items = body.flatMap((row): LegendItem[] => {
    const { props: item } = withProps(row.text);
    if (!item.label) {
      problems.push({
        line: row.line,
        text: "This needs a label, like [color: red, label: Error]",
      });
      return [];
    }
    let connector: Connector | undefined;
    if (item.connection) {
      connector = connectorOf(item.connection);
    }
    return [
      {
        label: item.label,
        color: colorNamed(item.color),
        connector,
        icon: item.icon,
        shape: shapeNamed(item.shape),
      },
    ];
  });
  const position = LEGEND_PLACES.find((place) => place === props.position) ?? "top-right";
  return { position, items };
}
