import type { CanvasEnd, CanvasLanguage, CanvasShape } from "@devidian/shared";

export const SHAPE_NAMES: Record<CanvasShape, string> = {
  rectangle: "Rectangle",
  rounded: "Rounded rectangle",
  pill: "Start or end",
  circle: "Circle",
  diamond: "Decision",
  parallelogram: "Input or output",
  hexagon: "Preparation",
  cylinder: "Database",
  document: "Document",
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
