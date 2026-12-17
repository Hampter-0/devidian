import {
  FORMULA_TASK_REFS,
  LOOKUP_TARGETS,
  formulaRefs,
  numberFormatSchema,
  type Field,
  type FieldConfig,
  type FieldType,
} from "@devidian/shared";

// The project's fields, and the field being changed, so a formula can't use itself.
export interface ConfigContext {
  projectFields: Field[];
  selfId?: string;
}

type Normalize = (config: FieldConfig, context: ConfigContext) => FieldConfig | string;

const FORMULA_FIELD_TYPES: readonly FieldType[] = ["number", "date", "formula"];
const TASK_REFS: readonly string[] = FORMULA_TASK_REFS;
const TARGETS: readonly string[] = LOOKUP_TARGETS;

function number(config: FieldConfig) {
  return { number: numberFormatSchema.parse(config.number ?? {}) };
}

function reference(config: FieldConfig) {
  if (!config.source) {
    return "Pick what the field points to";
  }
  return { source: config.source };
}

function lookup(config: FieldConfig, { projectFields }: ConfigContext) {
  const target = config.target ?? "title";
  const pointsAt = projectFields.find((field) => field.id === config.referenceFieldId);
  if (pointsAt?.type !== "reference") {
    return "Pick a reference field of this project";
  }
  if (!TARGETS.includes(target)) {
    return "Pick what to show";
  }
  return { referenceFieldId: pointsAt.id, target };
}

function usableRef(ref: string, { projectFields, selfId }: ConfigContext) {
  if (TASK_REFS.includes(ref)) {
    return true;
  }
  const fieldId = ref.replace(/^field:/, "");
  const used = projectFields.find((field) => `field:${field.id}` === ref);
  return fieldId !== selfId && used !== undefined && FORMULA_FIELD_TYPES.includes(used.type);
}

function refsOf(expression: string) {
  try {
    return formulaRefs(expression);
  } catch {
    return undefined;
  }
}

function formula(config: FieldConfig, context: ConfigContext) {
  const expression = config.expression?.trim() ?? "";
  const refs = refsOf(expression);
  if (expression === "" || !refs) {
    return "Write a formula that works";
  }
  const unknown = refs.find((ref) => !usableRef(ref, context));
  if (unknown) {
    return `The formula can't use {${unknown}}`;
  }
  return { expression, ...number(config) };
}

const NORMALIZE: Partial<Record<FieldType, Normalize>> = {
  number,
  reference,
  lookup,
  formula,
  id: (config) => ({ prefix: config.prefix ?? "" }),
  timer: (config) => ({ timerFormat: config.timerFormat ?? "hm" }),
};

// Keeps only the settings of the field's type, filling in defaults; a string is what's wrong.
export function normalizeConfig(
  type: FieldType,
  config: FieldConfig,
  context: ConfigContext,
): FieldConfig | string {
  const normalize = NORMALIZE[type];
  if (!normalize) {
    return {};
  }
  return normalize(config, context);
}
