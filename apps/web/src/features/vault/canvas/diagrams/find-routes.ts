import { Position } from "@xyflow/react";
import type { Place } from "../sketch-path.js";
import { sidePlace, tiedArea } from "./routes.js";
import {
  MARK,
  type Area,
  type LineTie,
  type SceneBlock,
  type SceneFrame,
  type SceneLine,
} from "./scene.js";
import {
  costOf,
  lengthOf,
  meets,
  segmentsOf,
  touches,
  withoutSpare,
  type Segment,
} from "./segments.js";

const OFF = 16;
const ACROSS = [Position.Right, Position.Left];
const SIDES = [...ACROSS, Position.Bottom, Position.Top];

type Size = Pick<Area, "width" | "height">;

interface Routes {
  lines: SceneLine[];
  // The lines that stay as they are.
  known: SceneLine[];
  // Whatever a line can go to.
  areas: Map<string, Area>;
  // What no line may go through.
  obstacles: Area[];
  sizeOf: (line: SceneLine) => Size;
}

// A row of a table can only be reached from beside it.
function sidesOf({ row }: LineTie) {
  if (row === undefined) {
    return SIDES;
  }
  return ACROSS;
}

function outOf({ x, y }: Place, side: Position): Place {
  return {
    [Position.Left]: { x: x - OFF, y },
    [Position.Right]: { x: x + OFF, y },
    [Position.Top]: { x, y: y - OFF },
    [Position.Bottom]: { x, y: y + OFF },
  }[side];
}

export const areasOf = (block: SceneBlock): Area[] => {
  if (block.kind !== "caption") {
    return [block];
  }
  const { x, y, width, height } = block;
  return [
    { x: x + (width - MARK) / 2, y, width: MARK, height: MARK },
    { x, y: y + MARK + 4, width, height: height - MARK - 4 },
  ];
};

// The words along a pool or lane.
const HEAD = 36;
export function headOf({ x, y, width, height, upright }: SceneFrame): Area {
  if (upright) {
    return { x, y, width: HEAD, height };
  }
  return { x, y, width, height: HEAD };
}

const rounded = (places: number[]) => [...new Set(places.map(Math.round))];

// Looks for the shortest way with the fewest corners that goes through nothing, and not over a
// line that is there already.
export function findRoutes({ lines, known, areas, obstacles, sizeOf }: Routes): SceneLine[] {
  const columns = rounded(obstacles.flatMap(({ x, width }) => [x - OFF, x + width + OFF]));
  const rows = rounded(obstacles.flatMap(({ y, height }) => [y - OFF, y + height + OFF]));
  const drawn = known.flatMap(({ points = [], to }) => segmentsOf(points, to?.key ?? ""));

  function waysBetween(a: Place, b: Place): Place[][] {
    return [
      [{ x: b.x, y: a.y }],
      [{ x: a.x, y: b.y }],
      ...[(a.x + b.x) / 2, ...columns].map((x) => [
        { x, y: a.y },
        { x, y: b.y },
      ]),
      ...[(a.y + b.y) / 2, ...rows].map((y) => [
        { x: a.x, y },
        { x: b.x, y },
      ]),
    ];
  }

  function routeBetween(from: LineTie, to: LineTie) {
    const [source, target] = [areas.get(from.key), areas.get(to.key)];
    if (!source || !target) {
      return [];
    }
    let best = Number.POSITIVE_INFINITY;
    let found: Segment[] = [];
    const consider = (points: Place[]) => {
      const segments = segmentsOf(withoutSpare(points), to.key);
      const cost = costOf(segments, obstacles, drawn, best);
      if (cost < best) {
        best = cost;
        found = segments;
      }
    };
    const pairs = sidesOf(from).flatMap((out) => sidesOf(to).map((into) => [out, into] as const));
    for (const [out, into] of pairs) {
      const [start, finish] = [
        sidePlace(tiedArea(from, source), out),
        sidePlace(tiedArea(to, target), into),
      ];
      const [a, b] = [outOf(start, out), outOf(finish, into)];
      waysBetween(a, b).forEach((way) => {
        consider([start, a, ...way, b, finish]);
      });
    }
    return found;
  }

  // In the middle of the longest piece where they are over nothing else.
  function placeWords(segments: Segment[], { width, height }: Size): Place | undefined {
    const places = segments.map((segment) => {
      const middle = {
        x: (segment.from.x + segment.to.x) / 2,
        y: (segment.from.y + segment.to.y) / 2,
      };
      const area = { x: middle.x - width / 2, y: middle.y - height / 2, width, height };
      const others = drawn.filter((other) => !segments.includes(other));
      const hits =
        5 * obstacles.filter((other) => meets(area, other)).length +
        others.filter((other) => touches(other, area)).length;
      return { middle, score: lengthOf(segment) - 1000 * hits };
    });
    return places.toSorted((a, b) => b.score - a.score)[0]?.middle;
  }

  const routes = new Map<string, Segment[]>();
  for (const line of lines) {
    if (line.from && line.to) {
      const segments = routeBetween(line.from, line.to);
      drawn.push(...segments);
      routes.set(line.id, segments);
    }
  }
  return lines.map((line) => {
    const segments = routes.get(line.id) ?? [];
    const end = segments.at(-1)?.to;
    if (!end) {
      return line;
    }
    const points = [...segments.map(({ from }) => from), end];
    return { ...line, points, labelAt: placeWords(segments, sizeOf(line)) };
  });
}
