import type { CSSProperties } from "react";
import { textStyle } from "../canvas-text.js";
import type { EntityModel } from "./entities.js";
import type { GraphPart } from "./graph.js";
import type { Look } from "./looks.js";
import { MARK, TABLE, type SceneBlock } from "./scene.js";

export function lookStyle({ font, pixels }: Pick<Look, "font" | "pixels">): CSSProperties {
  return textStyle({ textSize: pixels, font });
}

// How the words next to a line look.
export const lineLook = (look: Look | undefined, wrap: boolean): Look => ({
  label: "",
  fill: "pastel",
  effect: "plain",
  font: look?.font ?? "clean",
  pixels: Math.max(11, (look?.pixels ?? 13) - 1),
  wrap,
});

// With the size of its own words, when it has one.
export function sizedLook(look: Look, { pixels }: { pixels?: number }): Look {
  if (pixels === undefined) {
    return look;
  }
  return { ...look, pixels: Math.max(11, pixels - 1) };
}

export const WIDEST = 180;

// How much room words take, on more than one line when they get too wide.
export function wordsSize(text: string, look: Look, widest = WIDEST) {
  if (!text) {
    return { width: 0, height: 0 };
  }
  const style = lookStyle(look);
  const box = document.createElement("div");
  Object.assign(box.style, {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre-wrap",
    width: "max-content",
    fontFamily: style.fontFamily,
    fontSize: `${String(style.fontSize)}px`,
    lineHeight: String(style.lineHeight),
  });
  if (look.wrap) {
    box.style.maxWidth = `${String(widest)}px`;
    box.style.overflowWrap = "anywhere";
  }
  box.textContent = text;
  document.body.append(box);
  // A little wider, so that rounding never makes one more line.
  const size = { width: box.offsetWidth + 2, height: box.offsetHeight };
  box.remove();
  return size;
}

type Sized = Omit<SceneBlock, "x" | "y">;

// Shapes with slanted sides need more room for the same words.
const ROOM: Partial<Record<NonNullable<Look["shape"]>, [number, number]>> = {
  diamond: [1.7, 1.9],
  star: [1.9, 2.1],
  triangle: [1.8, 1.9],
  circle: [1.35, 1.35],
  hexagon: [1.35, 1.1],
  trapezoid: [1.35, 1],
  parallelogram: [1.3, 1],
  cylinder: [1, 1.35],
  document: [1, 1.25],
};

export const ICON = 28;

export function shapeSize({ key, look, parent }: GraphPart): Sized {
  const words = wordsSize(look.label, look);
  const [across, up] = ROOM[look.shape ?? "rounded"] ?? [1, 1];
  let { height } = words;
  if (look.icon) {
    height += ICON + 6;
  }
  return {
    key,
    look,
    parent,
    kind: "shape",
    width: Math.ceil(Math.max(110, (words.width + 32) * across)),
    height: Math.ceil(Math.max(48, (height + 24) * up)),
  };
}

// A picture with its name under it.
export function captionSize({ key, look, parent }: GraphPart): Sized {
  const words = wordsSize(look.label, look, 130);
  return {
    key,
    look,
    parent,
    kind: "caption",
    width: Math.max(MARK + 16, words.width),
    height: MARK + 6 + words.height,
  };
}

export function tableSize({ key, look, attributes }: EntityModel["entities"][number]): Sized {
  const widthOf = (text: string) => wordsSize(text, { ...look, wrap: false }).width;
  const widest = (texts: string[]) => Math.max(0, ...texts.map(widthOf));
  const names = widest(attributes.map(({ name }) => name));
  const types = widest(attributes.map(({ type }) => type));
  const more = widest(attributes.map((attribute) => attribute.more));
  return {
    key,
    look,
    kind: "table",
    rows: attributes,
    width: Math.max(150, widthOf(look.label) + 64, names + types + more + 72),
    height: TABLE.head + attributes.length * TABLE.row,
  };
}
