import type { CanvasEnd } from "@devidian/shared";
import type { ReactNode } from "react";

const FOOT = "M8 10L20 3M8 10L20 17M8 10H20";
const BAR = "M13 4V16";
const RING = <circle cx={4.5} cy={10} r={3.5} fill="#1c1c1c" />;

// Drawn to end at the right, where the line meets the node.
export const END_MARKS: Record<Exclude<CanvasEnd, "none">, ReactNode> = {
  arrow: <path d="M10 4.5L19 10L10 15.5" fill="none" strokeLinejoin="round" />,
  one: <path d={BAR} />,
  many: <path d={FOOT} fill="none" />,
  "zero-one": (
    <>
      <path d={BAR} />
      {RING}
    </>
  ),
  "zero-many": (
    <>
      <path d={FOOT} fill="none" />
      {RING}
    </>
  ),
};
