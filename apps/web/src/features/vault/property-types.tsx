import type { NoteProperty, PropertyType } from "@devidian/shared";
import {
  AlignLeft,
  Calendar,
  CalendarClock,
  Hash,
  List,
  SquareCheck,
  Tags,
  type LucideIcon,
} from "lucide-react";

export const TYPE_LABELS: Record<PropertyType, string> = {
  text: "Text",
  list: "List",
  number: "Number",
  checkbox: "Checkbox",
  date: "Date",
  datetime: "Date and time",
};

export const TYPE_ICONS: Record<NoteProperty["type"], LucideIcon> = {
  text: AlignLeft,
  list: List,
  number: Hash,
  checkbox: SquareCheck,
  date: Calendar,
  datetime: CalendarClock,
  tags: Tags,
};
