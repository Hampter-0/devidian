import {
  numberFormatSchema,
  type Field,
  type FieldValue,
  type NumberFormat,
  type TimerValue,
} from "@devidian/shared";

const CURRENCY_LOCALE = "en-US";

function formatted(value: number, format: NumberFormat) {
  const digits = { minimumFractionDigits: format.decimals, maximumFractionDigits: format.decimals };
  if (format.format === "percent") {
    return `${value.toLocaleString(CURRENCY_LOCALE, digits)}%`;
  }
  if (format.format === "currency") {
    return value.toLocaleString(CURRENCY_LOCALE, {
      ...digits,
      style: "currency",
      currency: format.currency,
    });
  }
  if (format.format === "none") {
    return value.toFixed(format.decimals);
  }
  return value.toLocaleString(CURRENCY_LOCALE, digits);
}

// 1,000.0, 100%, €100.00, 1,000 lbs or 1000, as the field is set up.
export function formatNumber(value: number, format: NumberFormat = numberFormatSchema.parse({})) {
  const text = formatted(value, format);
  if (format.format !== "custom" || format.label === "") {
    return text;
  }
  if (format.labelPosition === "left") {
    return `${format.label} ${text}`;
  }
  return `${text} ${format.label}`;
}

function twoDigits(value: number) {
  return String(Math.floor(value)).padStart(2, "0");
}

// The seconds a timer has run, the running part included.
export function timerSeconds(value: TimerValue, now = Date.now()) {
  if (!value.startedAt) {
    return value.seconds;
  }
  return value.seconds + Math.max(0, Math.floor((now - Date.parse(value.startedAt)) / 1000));
}

export function formatTimer(seconds: number, format: "hm" | "hms" = "hm") {
  const hours = seconds / 3600;
  const minutes = (seconds % 3600) / 60;
  if (format === "hms") {
    return `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(seconds % 60)}`;
  }
  return `${twoDigits(hours)}h ${twoDigits(minutes)}m`;
}

export function isTimer(value: FieldValue | undefined): value is TimerValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionNames(field: Field, ids: string[]) {
  return field.options.filter((option) => ids.includes(option.id)).map((option) => option.name);
}

// A lookup of whether tasks are done comes as "true" and "false".
const COMPLETION: Record<string, string> = { true: "Done", false: "Not done" };

function listText(field: Field, value: string[], labels: Record<string, string>) {
  if (field.type === "multi_select") {
    return optionNames(field, value).join(", ");
  }
  if (field.type === "lookup" && field.config.target === "completed") {
    return value.map((item) => COMPLETION[item] ?? item).join(", ");
  }
  return value.map((id) => labels[id] ?? id).join(", ");
}

function numberText(field: Field, value: number) {
  if (field.type === "id") {
    return `${field.config.prefix ?? ""}-${String(value)}`;
  }
  return formatNumber(value, field.config.number);
}

// A value as plain text, for sorting, grouping, searching and narrow places such as cards.
export function fieldText(
  field: Field,
  value: FieldValue | undefined,
  labels: Record<string, string>,
) {
  if (value === undefined || value === null) {
    return "";
  }
  if (isTimer(value)) {
    return formatTimer(timerSeconds(value), field.config.timerFormat);
  }
  if (Array.isArray(value)) {
    return listText(field, value, labels);
  }
  if (typeof value === "number") {
    return numberText(field, value);
  }
  if (field.type === "single_select") {
    return optionNames(field, [value]).join("");
  }
  if (field.type === "formula") {
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return value;
}
