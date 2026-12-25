import type { Look } from "./looks.js";
import { wordsSize } from "./measure.js";
import type { Message, SequenceModel, Step } from "./sequence.js";

const GAP = 48;
const ROOM = 28;
// How far a message to oneself sticks out.
export const LOOP = 36;

export const messagesIn = (steps: Step[]): Message[] =>
  steps.flatMap((step) => {
    if (step.kind === "message") {
      return [step];
    }
    if (step.kind === "block") {
      return messagesIn(step.steps);
    }
    return [];
  });

export const wordsLook = (look: Look | undefined): Look => ({
  label: "",
  fill: "pastel",
  effect: "plain",
  font: look?.font ?? "clean",
  pixels: Math.max(11, (look?.pixels ?? 13) - 1),
  wrap: true,
});

// Room between the columns for the longest message in between.
export function placeColumns({ columns, steps }: SequenceModel, look: Look) {
  const widths = columns.map((column) => {
    const icon = Number(column.look.icon !== undefined) * 26;
    return Math.max(96, wordsSize(column.look.label, column.look).width + ROOM + icon);
  });
  const gaps = columns.map((_column, index) => {
    return ((widths[index] ?? 0) + (widths[index + 1] ?? 0)) / 2 + GAP;
  });
  const at = new Map(columns.map(({ key }, index) => [key, index]));
  for (const { from, to, label } of messagesIn(steps)) {
    const [a = 0, b = 0] = [at.get(from) ?? 0, at.get(to) ?? 0].sort((one, other) => one - other);
    const words = wordsSize(label, look, 220).width + 56;
    if (a === b) {
      gaps[a] = Math.max(gaps[a] ?? 0, words + LOOP);
    }
    const now = gaps.slice(a, b).reduce((sum, gap) => sum + gap, 0);
    const short = Math.max(0, words - now);
    for (let index = a; index < b; index += 1) {
      gaps[index] = (gaps[index] ?? 0) + short / (b - a);
    }
  }
  const middles = new Map<string, number>();
  let x = (widths[0] ?? 0) / 2;
  columns.forEach(({ key }, index) => {
    middles.set(key, x);
    x += gaps[index] ?? 0;
  });
  return { middles, widths };
}
