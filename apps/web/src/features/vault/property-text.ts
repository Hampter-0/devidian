import type { NoteProperty } from "@devidian/shared";
import { plainDate } from "../../lib/due-date.js";
import { todayIsoDate } from "../../lib/iso-date.js";

// A day, or a day and time without a time zone.
export function momentLabel(value: string) {
  const [day = "", time = ""] = value.split("T");
  return `${plainDate(day, todayIsoDate())} ${time}`.trim();
}

// A value to read.
export function propertyText({ type, value }: NoteProperty) {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  if (type === "checkbox") {
    return ["No", "Yes"][Number(value)] ?? "";
  }
  if (value === null) {
    return "";
  }
  if (type === "date" || type === "datetime") {
    return momentLabel(value);
  }
  return String(value);
}
