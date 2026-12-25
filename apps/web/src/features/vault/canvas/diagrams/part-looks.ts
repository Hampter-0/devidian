import type { CanvasColor } from "@devidian/shared";
import { hexOf, looksOf, tint } from "../canvas-colors.js";
import type { Look } from "./looks.js";

// The colours of one thing. What has no colour of its own is gray.
export function blockColors({ color, fill }: Look) {
  if (!color) {
    return { fill: "#262626", line: "#a3a3a3", words: hexOf("default") };
  }
  const looks = looksOf({ color, fill } as Parameters<typeof looksOf>[0]);
  if (fill === "outline") {
    // Not see-through, or its shadow and the lines under it would show.
    return { ...looks, fill: "#1c1c1c" };
  }
  return looks;
}

export function frameColors({ color = "gray", fill }: Look) {
  const line = hexOf(color);
  if (fill === "outline") {
    return { fill: "transparent", line };
  }
  if (fill === "bold") {
    return { fill: tint(color, 30), line };
  }
  return { fill: tint(color, 10), line };
}

export const lineColor = (color: CanvasColor | undefined) => hexOf(color ?? "gray");
