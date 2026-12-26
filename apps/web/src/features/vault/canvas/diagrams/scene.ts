import type { CanvasColor, CanvasEnd } from "@devidian/shared";
import type { Place } from "../sketch-path.js";
import type { Attribute } from "./entities.js";
import type { Legend } from "./legend.js";
import type { Look } from "./looks.js";

export interface Area extends Place {
  width: number;
  height: number;
}

// Something in a diagram: a shape with words, an icon or small shape with words under it, or a
// table, or the head of a column.
export interface SceneBlock extends Area {
  key: string;
  kind: "shape" | "caption" | "table" | "head";
  look: Look;
  // The frame it is in.
  parent?: string;
  rows?: Attribute[];
}

export interface SceneFrame extends Area {
  key: string;
  look: Look;
  kind: "group" | "lane" | "part";
  parent?: string;
  // The words go up along the side.
  upright?: boolean;
  tag?: string;
  dashed?: boolean;
}

// Where a line starts or ends: a block or frame, or a row of it.
export interface LineTie {
  key: string;
  row?: number;
}

export interface SceneLine {
  id: string;
  from?: LineTie;
  to?: LineTie;
  route: "elbow" | "straight" | "arc";
  // The corners, once they are known.
  points?: Place[];
  label: string;
  labelAt?: Place;
  pixels?: number;
  start: CanvasEnd;
  end: CanvasEnd;
  // Written next to the ends.
  notes?: [string, string];
  dashed: boolean;
  color?: CanvasColor;
  faint?: boolean;
  wrap?: boolean;
}

export interface Scene {
  frames: SceneFrame[];
  blocks: SceneBlock[];
  lines: SceneLine[];
  // Shows when someone in a sequence is busy.
  bars: (Area & { color?: CanvasColor })[];
  // How far the words next to it go.
  words?: Area[];
  legend?: Legend;
  // Whether its parts can be dragged.
  loose: boolean;
}

// The size of a picture with its name under it.
export const MARK = 56;

// The height of the name of a table, and of each of its rows.
export const TABLE = { head: 38, row: 30 };

export function around(areas: Area[]): Area {
  if (areas.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const x = Math.min(...areas.map((area) => area.x));
  const y = Math.min(...areas.map((area) => area.y));
  return {
    x,
    y,
    width: Math.max(...areas.map((area) => area.x + area.width)) - x,
    height: Math.max(...areas.map((area) => area.y + area.height)) - y,
  };
}
