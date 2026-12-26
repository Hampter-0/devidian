import { cn } from "../../../../lib/cn.js";
import type { Place } from "../sketch-path.js";
import type { Look } from "./looks.js";
import { lookStyle, WIDEST } from "./measure.js";
import type { DrawnLine } from "./moves.js";

interface LineWordsProps {
  line: DrawnLine;
  look: Pick<Look, "font" | "pixels">;
  // Above the line instead of over it.
  bare: boolean;
  // Whether a click on them selects the line.
  pickable?: boolean;
}

const NOTE = 12;

// Next to where the line leaves a table, on the outside.
function noteAt({ x, y }: Place, other: Place) {
  let left = x + NOTE;
  if (other.x < x) {
    left = x - NOTE;
  }
  return { left, top: y - 10 };
}

export function LineWords({ line, look, bare, pickable }: LineWordsProps) {
  const { label, labelAt, notes, startAt, finishAt, wrap } = line;
  const style = lookStyle({ ...look, pixels: Math.max(11, (line.pixels ?? look.pixels) - 1) });
  let maxWidth = WIDEST + 10;
  if (bare) {
    maxWidth = 230;
  }
  const middle = "pointer-events-none absolute z-1 -translate-x-1/2 -translate-y-1/2";
  return (
    <>
      {label && (
        <p
          data-line={line.id}
          className={cn(
            middle,
            pickable && "pointer-events-auto cursor-pointer",
            "text-center",
            !bare && "rounded bg-bg px-1",
            wrap && "w-max wrap-anywhere whitespace-pre-wrap",
            !wrap && "whitespace-pre",
          )}
          style={{ ...style, left: labelAt.x, top: labelAt.y, maxWidth }}
        >
          {label}
        </p>
      )}
      {notes && (
        <>
          <span className={middle} style={{ ...style, ...noteAt(startAt, finishAt) }}>
            {notes[0]}
          </span>
          <span className={middle} style={{ ...style, ...noteAt(finishAt, startAt) }}>
            {notes[1]}
          </span>
        </>
      )}
    </>
  );
}
