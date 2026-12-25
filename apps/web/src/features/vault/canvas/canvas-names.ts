import type { CanvasDevice, CanvasEnd, CanvasLanguage, CanvasShape } from "@devidian/shared";

export const SHAPE_NAMES: Record<CanvasShape, string> = {
  rounded: "Rectangle",
  circle: "Ellipse",
  diamond: "Diamond",
  triangle: "Triangle",
  pill: "Oval",
  parallelogram: "Parallelogram",
  trapezoid: "Trapezoid",
  cylinder: "Cylinder",
  document: "Document",
  hexagon: "Hexagon",
  star: "Star",
  rectangle: "Sharp rectangle",
};

export const SHAPES = Object.keys(SHAPE_NAMES) as CanvasShape[];

export const DEVICE_NAMES: Record<CanvasDevice, string> = {
  phone: "Phone",
  tablet: "Tablet",
  desktop: "Desktop",
  browser: "Browser",
};

export const LANGUAGE_NAMES: Record<CanvasLanguage, string> = {
  plain: "Plain text",
  bash: "Bash",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  css: "CSS",
  go: "Go",
  java: "Java",
  javascript: "JavaScript",
  json: "JSON",
  kotlin: "Kotlin",
  markdown: "Markdown",
  php: "PHP",
  python: "Python",
  ruby: "Ruby",
  rust: "Rust",
  sql: "SQL",
  swift: "Swift",
  typescript: "TypeScript",
  xml: "HTML, XML",
  yaml: "YAML",
};

export const END_NAMES: Record<CanvasEnd, string> = {
  none: "Nothing",
  arrow: "Arrow",
  one: "One",
  many: "Many",
  "zero-one": "Zero or one",
  "zero-many": "Zero or many",
};
