import {
  parseFormula,
  PROJECT_COLORS,
  type CreateFieldInput,
  type Field,
  type FieldConfig,
  type FieldType,
} from "@devidian/shared";

export interface OptionDraft {
  // Stays the same while editing, so React keeps each row.
  key: string;
  id?: string;
  name: string;
  color: string;
}

export interface FieldDraft {
  name: string;
  // Null until "Add description" is clicked.
  description: string | null;
  type: FieldType;
  options: OptionDraft[];
  config: FieldConfig;
  inLibrary: boolean;
  notify: boolean;
}

// New options start green, red, then the other colours in turn.
const OPTION_COLORS = [...new Set(["#22c55e", "#ef4444", ...PROJECT_COLORS])];

export function newOption(index: number): OptionDraft {
  const color = OPTION_COLORS[index % OPTION_COLORS.length] ?? "#7c5cff";
  return { key: crypto.randomUUID(), name: "", color };
}

// What a new field of a type starts with.
export function configFor(type: FieldType): FieldConfig {
  if (type === "reference") {
    return { source: "tasks" };
  }
  if (type === "timer") {
    return { timerFormat: "hm" };
  }
  if (type === "id") {
    return { prefix: "" };
  }
  if (type === "formula") {
    return { expression: "" };
  }
  return {};
}

export function emptyDraft(type: FieldType = "single_select"): FieldDraft {
  return {
    name: "",
    description: null,
    type,
    options: [newOption(0), newOption(1)],
    config: configFor(type),
    inLibrary: false,
    notify: false,
  };
}

export function draftOf(field: Field): FieldDraft {
  return {
    name: field.name,
    description: field.description,
    type: field.type,
    options: field.options.map((option) => ({ ...option, key: option.id })),
    config: field.config,
    inLibrary: field.inLibrary,
    notify: field.notify,
  };
}

function isSelect(type: FieldType) {
  return type === "single_select" || type === "multi_select";
}

function formulaProblem(expression: string | undefined) {
  if (!expression?.trim()) {
    return "Write a formula";
  }
  try {
    parseFormula(expression);
    return undefined;
  } catch (error) {
    return (error as Error).message;
  }
}

// The first thing that stops the field from being saved, if any.
export function draftProblem(draft: FieldDraft): string | undefined {
  if (!draft.name.trim()) {
    return "Give the field a name";
  }
  if (isSelect(draft.type) && !draft.options.some((option) => option.name.trim())) {
    return "Add at least one option";
  }
  if (draft.type === "lookup" && !draft.config.referenceFieldId) {
    return "Pick a reference field";
  }
  if (draft.type === "id" && !draft.config.prefix?.trim()) {
    return "Give the ID a prefix";
  }
  if (draft.type === "formula") {
    return formulaProblem(draft.config.expression);
  }
  return undefined;
}

function optionsOf(draft: FieldDraft) {
  if (!isSelect(draft.type)) {
    return [];
  }
  return draft.options
    .filter((option) => option.name.trim())
    .map(({ id, name, color }) => ({ id, name: name.trim(), color }));
}

function descriptionOf(draft: FieldDraft) {
  const text = draft.description?.trim();
  if (!text) {
    return null;
  }
  return text;
}

export function inputOf(draft: FieldDraft): CreateFieldInput {
  return {
    name: draft.name.trim(),
    description: descriptionOf(draft),
    type: draft.type,
    config: draft.config,
    options: optionsOf(draft),
    inLibrary: draft.inLibrary,
    notify: draft.notify,
  };
}
