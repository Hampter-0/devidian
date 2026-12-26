import {
  CANVAS_SHAPES,
  type CanvasColor,
  type CanvasFill,
  type CanvasFont,
  type CanvasShape,
} from "@devidian/shared";
import { COLOR_NAMES } from "../canvas-colors.js";
import type { Props } from "./read-code.js";
import { CHOICES, type Settings } from "./settings.js";

// How one thing in a diagram looks: its own properties, and those of the diagram for the rest.
export interface Look {
  label: string;
  color?: CanvasColor;
  icon?: string;
  shape?: CanvasShape;
  link?: string;
  fill: CanvasFill;
  effect: "shadow" | "plain" | "watercolor";
  font: CanvasFont;
  pixels: number;
  wrap: boolean;
}

const PIXELS = { small: 13, medium: 17, large: 22 };
export const pixelsNamed = (size = "") =>
  Object.entries(PIXELS).find(([name]) => name === size.toLowerCase())?.[1];

const OTHER_NAMES: Record<string, CanvasShape> = {
  rectangle: "rounded",
  ellipse: "circle",
  oval: "pill",
};
const OTHER_COLORS: Record<string, CanvasColor> = {
  grey: "gray",
  violet: "purple",
  teal: "cyan",
  black: "#000000",
  white: "#ffffff",
};

export function colorNamed(text = ""): CanvasColor | undefined {
  const name = text.toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(name)) {
    return name;
  }
  if (/^#[0-9a-f]{3}$/.test(name)) {
    return name.replace(/[0-9a-f]/g, "$&$&");
  }
  return COLOR_NAMES.find((color) => color === name) ?? OTHER_COLORS[name];
}

export function shapeNamed(text = ""): CanvasShape | undefined {
  const name = text.toLowerCase();
  return OTHER_NAMES[name] ?? CANVAS_SHAPES.find((shape) => shape === name);
}

function chosen<K extends keyof typeof CHOICES>(name: K, props: Props, settings: Settings) {
  const choices: readonly Settings[K][] = CHOICES[name] as unknown as readonly Settings[K][];
  return choices.find((choice) => choice === props[name.toLowerCase()]) ?? settings[name];
}

// Only addresses of the web, so nothing else can run when someone clicks it.
function linkIn(text = "") {
  if (/^https?:\/\//i.test(text)) {
    return text;
  }
  return undefined;
}

export function lookOf(name: string, props: Props, settings: Settings): Look {
  return {
    label: (props.label ?? name).replaceAll("\\n", "\n"),
    color: colorNamed(props.color),
    icon: props.icon,
    shape: shapeNamed(props.shape),
    link: linkIn(props.link),
    fill: chosen("colorMode", props, settings),
    effect: chosen("styleMode", props, settings),
    font: chosen("typeface", props, settings),
    pixels: PIXELS[chosen("textSize", props, settings)],
    wrap: chosen("wrap", props, settings) === "on",
  };
}
