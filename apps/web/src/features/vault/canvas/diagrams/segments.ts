import type { Place } from "../sketch-path.js";
import type { Area } from "./scene.js";

// What makes a route worse, in pixels of extra length.
const COST = { bend: 40, through: 2000, cross: 30, along: 150, joined: 20 };

export interface Segment {
  from: Place;
  to: Place;
  target: string;
}

const isFlat = ({ from, to }: Segment) => Math.abs(from.y - to.y) < 0.5;
export const lengthOf = ({ from, to }: Segment) =>
  Math.abs(from.x - to.x) + Math.abs(from.y - to.y);

// Without the points that lie on a straight line, or on top of each other.
export function withoutSpare(points: Place[]) {
  const kept: Place[] = [];
  const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
  for (const point of points) {
    const [before, last] = [kept.at(-2), kept.at(-1)];
    const onOne = (key: "x" | "y") =>
      before && last && near(before[key], last[key]) && near(last[key], point[key]);
    if (last && (onOne("x") || onOne("y") || (near(last.x, point.x) && near(last.y, point.y)))) {
      kept.pop();
    }
    kept.push(point);
  }
  return kept;
}

export function segmentsOf(points: Place[], target: string): Segment[] {
  return points.slice(1).map((to, index) => ({ from: points[index] ?? to, to, target }));
}

// How far two pieces lie over each other.
function overlap(a: Segment, b: Segment): number {
  if (isFlat(a) !== isFlat(b)) {
    return 0;
  }
  let [along, across]: ("x" | "y")[] = ["y", "x"];
  if (isFlat(a)) {
    [along, across] = ["x", "y"];
  }
  if (!along || !across || Math.abs(a.from[across] - b.from[across]) > 6) {
    return 0;
  }
  const start = Math.max(
    Math.min(a.from[along], a.to[along]),
    Math.min(b.from[along], b.to[along]),
  );
  const end = Math.min(Math.max(a.from[along], a.to[along]), Math.max(b.from[along], b.to[along]));
  return Math.max(0, end - start);
}

export function touches({ from, to }: Segment, { x, y, width, height }: Area) {
  return (
    Math.min(from.x, to.x) < x + width - 1 &&
    Math.max(from.x, to.x) > x + 1 &&
    Math.min(from.y, to.y) < y + height - 1 &&
    Math.max(from.y, to.y) > y + 1
  );
}

export const meets = (a: Area, b: Area) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const crosses = (a: Segment, b: Segment) =>
  isFlat(a) !== isFlat(b) &&
  touches(a, {
    x: Math.min(b.from.x, b.to.x) - 2,
    y: Math.min(b.from.y, b.to.y) - 2,
    width: Math.abs(b.from.x - b.to.x) + 4,
    height: Math.abs(b.from.y - b.to.y) + 4,
  });

function costBeside(segment: Segment, other: Segment) {
  const shared = overlap(segment, other);
  if (shared > 4 && other.target === segment.target) {
    return COST.joined;
  }
  if (shared > 4) {
    return COST.along + 3 * shared;
  }
  return COST.cross * Number(crosses(segment, other));
}

export function costOf(segments: Segment[], obstacles: Area[], drawn: Segment[], best: number) {
  let cost = segments.reduce((sum, segment) => sum + lengthOf(segment) + COST.bend, 0);
  for (const segment of segments) {
    if (cost >= best) {
      return cost;
    }
    cost += obstacles.filter((area) => touches(segment, area)).length * COST.through;
    cost += drawn.reduce((sum, other) => sum + costBeside(segment, other), 0);
  }
  return cost;
}
