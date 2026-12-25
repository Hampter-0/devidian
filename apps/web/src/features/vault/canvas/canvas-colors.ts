import type { CanvasColor, CanvasNode, NamedCanvasColor } from "@devidian/shared";

const HEX: Record<NamedCanvasColor, string> = {
  default: "#ededed",
  gray: "#a3a3a3",
  purple: "#7c5cff",
  blue: "#3b82f6",
  cyan: "#06b6d4",
  green: "#22c55e",
  yellow: "#eab308",
  orange: "#f97316",
  red: "#ef4444",
  pink: "#ec4899",
};

export const COLOR_NAMES = Object.keys(HEX) as NamedCanvasColor[];

// The colours to pick from, in the order they show.
export const SWATCHES: NamedCanvasColor[] = [
  "default",
  "yellow",
  "green",
  "blue",
  "purple",
  "red",
  "orange",
  "gray",
  "cyan",
  "pink",
];

export function hexOf(color: CanvasColor) {
  if (color.startsWith("#")) {
    return color;
  }
  return HEX[color as NamedCanvasColor];
}

// The same colour, see-through.
export const tint = (color: CanvasColor, percent: number) =>
  `color-mix(in srgb, ${hexOf(color)} ${String(percent)}%, #1c1c1c)`;

function isLight(hex: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return red * 0.3 + green * 0.59 + blue * 0.11 > 150;
}

type Filled = Extract<CanvasNode, { kind: "shape" }>;

// What a shape looks like inside, around it and in its words.
export function looksOf({ color, stroke, fill = "pastel", empty = false }: Filled) {
  const line = hexOf(stroke ?? color);
  if (empty || fill === "outline") {
    return { fill: "transparent", line, words: hexOf("default") };
  }
  if (fill === "pastel") {
    return { fill: tint(color, 32), line, words: hexOf("default") };
  }
  let words = hexOf("default");
  if (color === "default") {
    words = "#1c1c1c";
  } else if (isLight(hexOf(color))) {
    // Not the colour of the canvas, as these words stay dark in a light picture.
    words = "#1b1b1b";
  }
  return { fill: hexOf(color), line, words };
}
