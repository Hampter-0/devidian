import type { CanvasShape } from "@devidian/shared";

type Point = [number, number];

const CORNER = 10;

const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function towards([x, y]: Point, to: Point, distance: number): Point {
  const length = Math.hypot(to[0] - x, to[1] - y) || 1;
  const part = Math.min(distance / length, 0.5);
  return [x + (to[0] - x) * part, y + (to[1] - y) * part];
}

// A side with a slight bend, the way a hand draws one. It bends the same way every time.
function side(from: Point, to: Point, index: number) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const bend = Math.min(1.6, length / 80) * ([1, -0.7, 0.5, -1][index % 4] ?? 1);
  const middle: Point = [
    from[0] + dx * 0.4 + (dy / length) * bend,
    from[1] + dy * 0.4 - (dx / length) * bend,
  ];
  return `Q${at(middle)} ${at(to)}`;
}

// A closed shape through these corners, a little round at each of them.
function drawn(corners: Point[], roundness = CORNER) {
  const low = Math.max(...corners.map(([, y]) => y));
  const radius = Math.min(roundness, low / 5);
  const sides = corners.map((corner, index) => {
    const before = corners.at(index - 1) ?? corner;
    const after = corners[(index + 1) % corners.length] ?? corner;
    return { corner, start: towards(corner, before, radius), end: towards(corner, after, radius) };
  });
  const parts = sides.map(({ corner, end }, index) => {
    const next = sides[(index + 1) % sides.length];
    if (!next) {
      return "";
    }
    return `Q${at(corner)} ${at(end)}${side(end, next.start, index)}`;
  });
  const first = sides[0]?.start ?? [0, 0];
  return `M${at(first)}${parts.join("")}Z`;
}

function ellipse(w: number, h: number) {
  const arc = `A${String(w / 2)} ${String(h / 2)} 0 1 1`;
  return `M0 ${String(h / 2)}${arc} ${String(w)} ${String(h / 2)}${arc} 0 ${String(h / 2)}Z`;
}

function pill(w: number, h: number) {
  const r = Math.min(w, h) / 2;
  const arc = `A${String(r)} ${String(r)} 0 0 1`;
  const [right, low] = [w - r, h - r];
  return [
    `M${at([r, 0])}${side([r, 0], [right, 0], 0)}${arc} ${at([w, r])}`,
    `L${at([w, low])}${arc} ${at([right, h])}`,
    `${side([right, h], [r, h], 2)}${arc} ${at([0, low])}`,
    `L${at([0, r])}${arc} ${at([r, 0])}Z`,
  ].join("");
}

function star(w: number, h: number) {
  const corners = Array.from({ length: 10 }, (_, index): Point => {
    let reach = 1;
    if (index % 2 === 1) {
      reach = 0.45;
    }
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    return [(w / 2) * (1 + reach * Math.cos(angle)), (h / 2) * (1 + reach * Math.sin(angle))];
  });
  return drawn(corners, 4);
}

const PATHS: Record<CanvasShape, (w: number, h: number) => string> = {
  rectangle: (w, h) => `M0 0H${String(w)}V${String(h)}H0Z`,
  rounded: (w, h) =>
    drawn([
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ]),
  pill,
  circle: ellipse,
  diamond: (w, h) =>
    drawn([
      [w / 2, 0],
      [w, h / 2],
      [w / 2, h],
      [0, h / 2],
    ]),
  triangle: (w, h) =>
    drawn([
      [w / 2, 0],
      [w, h],
      [0, h],
    ]),
  trapezoid: (w, h) => {
    const slant = Math.min(w / 4, 32);
    return drawn([
      [slant, 0],
      [w - slant, 0],
      [w, h],
      [0, h],
    ]);
  },
  star,
  parallelogram: (w, h) => {
    const slant = Math.min(w / 4, 24);
    return drawn([
      [slant, 0],
      [w, 0],
      [w - slant, h],
      [0, h],
    ]);
  },
  hexagon: (w, h) => {
    const corner = Math.min(w / 4, h / 2);
    return drawn([
      [corner, 0],
      [w - corner, 0],
      [w, h / 2],
      [w - corner, h],
      [corner, h],
      [0, h / 2],
    ]);
  },
  cylinder: (w, h) => {
    const lid = Math.min(12, h / 6);
    const [right, top, bottom] = [String(w), String(lid), String(h - lid)];
    const arc = `A${String(w / 2)} ${top} 0 0`;
    return `M0 ${top}${arc} 1 ${right} ${top}V${bottom}${arc} 1 0 ${bottom}ZM0 ${top}${arc} 0 ${right} ${top}`;
  },
  document: (w, h) => {
    const wave = Math.min(12, h / 6);
    const low = String(h - wave);
    return [
      `M0 0H${String(w)}V${low}`,
      `Q${String((w * 3) / 4)} ${String(h - 3 * wave)} ${String(w / 2)} ${low}`,
      `T0 ${low}Z`,
    ].join("");
  },
};

export function shapePath(shape: CanvasShape, width: number, height: number) {
  return PATHS[shape](width, height);
}

// How far the words stay from the sides, so they stay inside the shape.
export function roomInside(shape: CanvasShape): string {
  if (shape === "diamond" || shape === "star") {
    return "8px 22%";
  }
  if (shape === "triangle") {
    return "30% 22% 4px";
  }
  if (shape === "circle" || shape === "hexagon" || shape === "parallelogram") {
    return "8px 14%";
  }
  return "8px 14px";
}
