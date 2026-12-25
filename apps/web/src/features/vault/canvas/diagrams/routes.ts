import { getBezierPath, getSmoothStepPath, Position } from "@xyflow/react";
import type { Place } from "../sketch-path.js";
import { withEndsOnto } from "./onto-shape.js";
import { MARK, TABLE, type Area, type LineTie, type SceneLine } from "./scene.js";

export interface Route {
  path: string;
  middle: Place;
  startAt: Place;
  finishAt: Place;
}

const at = ({ x, y }: Place) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const ROUND = 8;

function towards(from: Place, to: Place, distance: number): Place {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const part = Math.min(distance / length, 0.5);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

// Halfway along the line.
function middleOf(points: Place[]): Place {
  const [first = { x: 0, y: 0 }, ...rest] = points;
  const lengths = rest.map((point, index) => {
    const before = points[index] ?? point;
    return Math.hypot(point.x - before.x, point.y - before.y);
  });
  let left = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (const [index, length] of lengths.entries()) {
    const [from = first, to = first] = [points[index], points[index + 1]];
    if (left <= length) {
      const part = left / (length || 1);
      return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    }
    left -= length;
  }
  return first;
}

// A line through these points, a little round at every corner.
export function throughPoints(points: Place[]): Route {
  const start = points[0] ?? { x: 0, y: 0 };
  const finish = points.at(-1) ?? start;
  const corners = points.slice(1, -1).map((corner, index) => {
    const before = towards(corner, points[index] ?? corner, ROUND);
    const after = towards(corner, points[index + 2] ?? corner, ROUND);
    return `L${at(before)}Q${at(corner)} ${at(after)}`;
  });
  const path = `M${at(start)}${corners.join("")}L${at(finish)}`;
  return { path, middle: middleOf(points), startAt: start, finishAt: finish };
}

export const centerOf = ({ x, y, width, height }: Area): Place => ({
  x: x + width / 2,
  y: y + height / 2,
});

// Where the way from the middle of a box to somewhere else leaves it.
function borderOf(box: Area, to: Place): Place {
  const center = centerOf(box);
  const [dx, dy] = [to.x - center.x, to.y - center.y];
  const reach = Math.max(
    Math.abs(dx) / (box.width / 2 || 1),
    Math.abs(dy) / (box.height / 2 || 1),
    Number.EPSILON,
  );
  return { x: center.x + dx / reach, y: center.y + dy / reach };
}

// Beside a picture with its name under it, a line goes to the picture.
export function sidePlace(area: Area & { kind?: string }, side: Position): Place {
  let { x, width } = area;
  const { y, height, kind } = area;
  const center = centerOf(area);
  if (kind === "caption") {
    [x, width] = [center.x - MARK / 2, MARK];
    center.y = y + MARK / 2;
  }
  return {
    [Position.Left]: { x, y: center.y },
    [Position.Right]: { x: x + width, y: center.y },
    [Position.Top]: { x: center.x, y },
    [Position.Bottom]: { x: center.x, y: y + height },
  }[side];
}

const flipped = (sides: [Position, Position], flip: boolean): [Position, Position] => {
  if (flip) {
    return [sides[1], sides[0]];
  }
  return sides;
};

// The sides that face each other, across the widest gap between two boxes.
export function facingSides(from: Area, to: Area, onlyAcross: boolean): [Position, Position] {
  const [a, b] = [centerOf(from), centerOf(to)];
  const across = Math.abs(b.x - a.x) - (from.width + to.width) / 2;
  const down = Math.abs(b.y - a.y) - (from.height + to.height) / 2;
  if (onlyAcross && across < 0) {
    return [Position.Right, Position.Right];
  }
  if (onlyAcross || across >= down) {
    return flipped([Position.Right, Position.Left], b.x < a.x);
  }
  return flipped([Position.Bottom, Position.Top], b.y < a.y);
}

export function betweenSides(
  from: Area,
  to: Area,
  [sourcePosition, targetPosition]: [Position, Position],
  arc = false,
): Route {
  const start = sidePlace(from, sourcePosition);
  const finish = sidePlace(to, targetPosition);
  const ends = {
    sourceX: start.x,
    sourceY: start.y,
    sourcePosition,
    targetX: finish.x,
    targetY: finish.y,
    targetPosition,
  };
  let [path, x, y] = getSmoothStepPath({ ...ends, borderRadius: ROUND, offset: 22 });
  if (arc) {
    [path, x, y] = getBezierPath(ends);
  }
  return { path, middle: { x, y }, startAt: start, finishAt: finish };
}

// The part of a block that a line is tied to.
export function tiedArea(tie: LineTie, area: Area): Area {
  if (tie.row === undefined) {
    return area;
  }
  return { ...area, y: area.y + TABLE.head + tie.row * TABLE.row, height: TABLE.row };
}

export function routeOf(line: SceneLine, from: Area, to: Area): Route {
  const rows = line.from?.row !== undefined || line.to?.row !== undefined;
  if (line.route === "straight") {
    const ends = [borderOf(from, centerOf(to)), borderOf(to, centerOf(from))];
    return throughPoints(withEndsOnto(ends, from, to));
  }
  return betweenSides(from, to, facingSides(from, to, rows), line.route === "arc");
}
