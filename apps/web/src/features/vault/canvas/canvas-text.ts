import type { CanvasAlign, CanvasFont, CanvasTextSize, CanvasWidth } from "@devidian/shared";
import type { CSSProperties } from "react";

const NAMED = { small: 12, medium: 14, large: 20 };

export const SIZES = [
  { label: "Small", pixels: 12 },
  { label: "Medium", pixels: 14 },
  { label: "Large", pixels: 20 },
  { label: "X-Large", pixels: 28 },
];

export const FONT_NAMES: Record<CanvasFont, string> = {
  rough: "Rough",
  clean: "Clean",
  mono: "Mono",
};

export const LINE_WIDTHS: Record<CanvasWidth, number> = { s: 1, m: 1.75, l: 3, xl: 5 };

export function pixelsOf(size: CanvasTextSize = "medium") {
  if (typeof size === "number") {
    return size;
  }
  return NAMED[size];
}

export function sizeName(size: CanvasTextSize | undefined) {
  const pixels = pixelsOf(size);
  return SIZES.find((choice) => choice.pixels === pixels)?.label ?? `${String(pixels)}px`;
}

interface Written {
  textSize?: CanvasTextSize;
  font?: CanvasFont;
  align?: CanvasAlign;
}

export function textStyle({ textSize, font = "clean", align }: Written): CSSProperties {
  let fontSize = pixelsOf(textSize);
  let fontFamily = "var(--font-sans)";
  if (font === "mono") {
    fontFamily = "var(--font-mono)";
  }
  if (font === "rough") {
    // Handwriting is smaller than other letters of the same size.
    fontSize = Math.round(fontSize * 1.3);
    fontFamily = "var(--font-hand)";
  }
  return { fontSize, fontFamily, lineHeight: 1.35, textAlign: align };
}

const STEPS = [8, 10, 12, 14, 16, 20, 24, 28, 36, 48, 64, 96];

// The next size up or down.
export function stepped(size: CanvasTextSize | undefined, by: 1 | -1) {
  const pixels = pixelsOf(size);
  if (by === 1) {
    return STEPS.find((step) => step > pixels) ?? pixels;
  }
  return STEPS.findLast((step) => step < pixels) ?? pixels;
}
