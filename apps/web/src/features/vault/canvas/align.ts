import type { Box } from "./canvas-moves.js";
import type { Place } from "./sketch-path.js";

export type Alignment =
  "left" | "right" | "center" | "across" | "top" | "bottom" | "middle" | "down";

export const ALIGNMENTS: { to: Alignment; label: string; keys: string }[] = [
  { to: "left", label: "Align left", keys: "ctrl+shift+arrowleft" },
  { to: "right", label: "Align right", keys: "ctrl+shift+arrowright" },
  { to: "center", label: "Centre horizontally", keys: "" },
  { to: "across", label: "Distribute horizontally", keys: "alt+h" },
  { to: "top", label: "Align top", keys: "ctrl+shift+arrowup" },
  { to: "bottom", label: "Align bottom", keys: "ctrl+shift+arrowdown" },
  { to: "middle", label: "Centre vertically", keys: "" },
  { to: "down", label: "Distribute vertically", keys: "alt+v" },
];

interface Span {
  key: string;
  start: number;
  size: number;
}

// Gives everything between the first and the last the same room in between.
function spread(spans: Span[]) {
  const sorted = spans.toSorted((a, b) => a.start - b.start);
  const [first, last] = [sorted[0], sorted.at(-1)];
  const starts = new Map<string, number>();
  if (!first || !last) {
    return starts;
  }
  const taken = sorted.reduce((sum, { size }) => sum + size, 0);
  const gap = (last.start + last.size - first.start - taken) / (sorted.length - 1);
  let at = first.start;
  for (const { key, size } of sorted) {
    starts.set(key, at);
    at += size + gap;
  }
  return starts;
}

function lined(spans: Span[], to: "start" | "end" | "middle" | "spread") {
  if (to === "spread") {
    return spread(spans);
  }
  const start = Math.min(...spans.map((span) => span.start));
  const end = Math.max(...spans.map((span) => span.start + span.size));
  return new Map(
    spans.map(({ key, size }) => {
      if (to === "start") {
        return [key, start];
      }
      if (to === "end") {
        return [key, end - size];
      }
      return [key, (start + end - size) / 2];
    }),
  );
}

const ACROSS = { left: "start", right: "end", center: "middle", across: "spread" } as const;
const DOWN = { top: "start", bottom: "end", middle: "middle", down: "spread" } as const;

// How far everything has to go to stand in line.
export function shiftsTo(boxes: Map<string, Box>, to: Alignment): Map<string, Place> {
  const all = [...boxes];
  if (all.length < 2) {
    return new Map();
  }
  if (to in ACROSS) {
    const spans = all.map(([key, { x, width }]) => ({ key, start: x, size: width }));
    const starts = lined(spans, ACROSS[to as keyof typeof ACROSS]);
    return new Map(all.map(([key, { x }]) => [key, { x: (starts.get(key) ?? x) - x, y: 0 }]));
  }
  const spans = all.map(([key, { y, height }]) => ({ key, start: y, size: height }));
  const starts = lined(spans, DOWN[to as keyof typeof DOWN]);
  return new Map(all.map(([key, { y }]) => [key, { x: 0, y: (starts.get(key) ?? y) - y }]));
}
