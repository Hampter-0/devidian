import {
  notePropertiesSchema,
  notePropertySchema,
  PROPERTIES_MAX,
  TAGS,
  type NoteProperty,
} from "@devidian/shared";
import { parse, stringify } from "yaml";

// The title of a note whose file couldn't have the same name.
const TITLE = "devidian-title";
const BLOCK = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MOMENT = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2})(?::\d{2})?$/;

export function withFrontmatter(content: string, properties: NoteProperty[], title?: string) {
  const values: Record<string, unknown> = {};
  if (title !== undefined) {
    values[TITLE] = title;
  }
  for (const { name, value } of properties) {
    values[name] = value;
  }
  if (Object.keys(values).length === 0) {
    return content;
  }
  return `---\n${stringify(values)}---\n${content}`;
}

const words = (value: unknown): string[] =>
  [value]
    .flat()
    .filter((item) => ["string", "number", "boolean"].includes(typeof item))
    .map((item) => String(item).trim())
    .filter((item) => item !== "");

function propertyOf(name: string, value: unknown): unknown {
  if (name.toLowerCase() === TAGS || name.toLowerCase() === "tag") {
    const tags = words(value).flatMap((text) => text.split(/[,\s]+/));
    const value_ = [...new Set(tags.map((tag) => tag.replace(/^#/, "")).filter(Boolean))];
    return { type: "tags", name: TAGS, value: value_ };
  }
  if (typeof value === "boolean") {
    return { type: "checkbox", name, value };
  }
  if (typeof value === "number") {
    return { type: "number", name, value };
  }
  if (Array.isArray(value)) {
    return { type: "list", name, value: words(value) };
  }
  const text = words(value)[0] ?? "";
  if (DAY.test(text)) {
    return { type: "date", name, value: text };
  }
  const moment = MOMENT.exec(text)?.[1];
  if (moment) {
    return { type: "datetime", name, value: moment.replace(" ", "T") };
  }
  if (value !== null && typeof value === "object") {
    return { type: "text", name, value: JSON.stringify(value) };
  }
  return { type: "text", name, value: text };
}

interface Parsed {
  title: string | undefined;
  properties: NoteProperty[];
  content: string;
}

// Takes the properties off the start of a markdown file. What can't be one is left out.
export function readFrontmatter(file: string): Parsed {
  const plain = { title: undefined, properties: [], content: file.replace(/^\uFEFF/, "") };
  const block = BLOCK.exec(file);
  if (!block) {
    return plain;
  }
  let values: unknown;
  try {
    values = parse(block[1] ?? "");
  } catch {
    return plain;
  }
  if (values !== null && (typeof values !== "object" || Array.isArray(values))) {
    return plain;
  }
  const { [TITLE]: title, ...others } = (values ?? {}) as Record<string, unknown>;
  const names = new Set<string>();
  const properties = Object.entries(others).flatMap(([name, value]) => {
    const property = notePropertySchema.safeParse(propertyOf(name, value)).data;
    if (!property || names.has(property.name.toLowerCase())) {
      return [];
    }
    names.add(property.name.toLowerCase());
    return [property];
  });
  return {
    title: words(title)[0],
    properties: notePropertiesSchema.parse(properties.slice(0, PROPERTIES_MAX)),
    content: file.slice(block[0].length),
  };
}
