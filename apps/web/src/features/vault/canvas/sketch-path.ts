import { CANVAS_POINTS_MAX } from "@devidian/shared";

export interface Place {
  x: number;
  y: number;
}

// Leaves out points that hardly add anything, and keeps to what fits.
function thinned(points: Place[]) {
  const kept = points.filter((point, index) => {
    const before = points[index - 1];
    return !before || Math.hypot(point.x - before.x, point.y - before.y) > 0.8;
  });
  const step = Math.ceil(kept.length / CANVAS_POINTS_MAX);
  return kept.filter((_, index) => index % step === 0);
}

// What a hand drew as an item: where its corner is, and its points from there.
export function sketchOf(drawn: Place[]) {
  const points = thinned(drawn);
  const x = Math.min(...points.map((point) => point.x));
  const y = Math.min(...points.map((point) => point.y));
  const round = (value: number) => Math.round(value * 10) / 10;
  const width = Math.max(1, round(Math.max(...points.map((point) => point.x)) - x));
  const height = Math.max(1, round(Math.max(...points.map((point) => point.y)) - y));
  return {
    at: { x, y },
    size: { width, height, drawnWidth: width, drawnHeight: height },
    points: points.flatMap((point) => [round(point.x - x), round(point.y - y)]),
  };
}

// A smooth line past all of them.
export function sketchPath(flat: number[], scaleX = 1, scaleY = 1) {
  const points: Place[] = [];
  for (let index = 0; index + 1 < flat.length; index += 2) {
    points.push({ x: (flat[index] ?? 0) * scaleX, y: (flat[index + 1] ?? 0) * scaleY });
  }
  const [first] = points;
  if (!first) {
    return "";
  }
  const at = ({ x, y }: Place) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  if (points.length < 3) {
    return `M${at(first)}L${at(points.at(-1) ?? first)}`;
  }
  const middles = points.slice(1, -1).map((point, index) => {
    const next = points[index + 2] ?? point;
    return `Q${at(point)} ${at({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 })}`;
  });
  return `M${at(first)}${middles.join("")}L${at(points.at(-1) ?? first)}`;
}
