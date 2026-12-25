import type { CanvasShape } from "@devidian/shared";

function rounded(w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  return [
    `M${String(r)} 0H${String(w - r)}A${String(r)} ${String(r)} 0 0 1 ${String(w)} ${String(r)}`,
    `V${String(h - r)}A${String(r)} ${String(r)} 0 0 1 ${String(w - r)} ${String(h)}`,
    `H${String(r)}A${String(r)} ${String(r)} 0 0 1 0 ${String(h - r)}`,
    `V${String(r)}A${String(r)} ${String(r)} 0 0 1 ${String(r)} 0Z`,
  ].join("");
}

function through(...points: [number, number][]) {
  return `M${points.map(([x, y]) => `${String(x)} ${String(y)}`).join("L")}Z`;
}

const PATHS: Record<CanvasShape, (w: number, h: number) => string> = {
  rectangle: (w, h) => through([0, 0], [w, 0], [w, h], [0, h]),
  rounded: (w, h) => rounded(w, h, 12),
  pill: (w, h) => rounded(w, h, h / 2),
  circle: (w, h) => {
    const arc = `A${String(w / 2)} ${String(h / 2)} 0 1 1`;
    return `M0 ${String(h / 2)}${arc} ${String(w)} ${String(h / 2)}${arc} 0 ${String(h / 2)}Z`;
  },
  diamond: (w, h) => through([w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]),
  parallelogram: (w, h) => {
    const slant = Math.min(w / 4, 24);
    return through([slant, 0], [w, 0], [w - slant, h], [0, h]);
  },
  hexagon: (w, h) => {
    const corner = Math.min(w / 4, h / 2);
    return through(
      [corner, 0],
      [w - corner, 0],
      [w, h / 2],
      [w - corner, h],
      [corner, h],
      [0, h / 2],
    );
  },
  cylinder: (w, h) => {
    const lid = Math.min(12, h / 6);
    const [side, top, bottom] = [String(w), String(lid), String(h - lid)];
    const arc = `A${String(w / 2)} ${top} 0 0`;
    return `M0 ${top}${arc} 1 ${side} ${top}V${bottom}${arc} 1 0 ${bottom}ZM0 ${top}${arc} 0 ${side} ${top}`;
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
