import {
  CalendarDays,
  CalendarPlus,
  CircleCheck,
  CircleCheckBig,
  Clock,
  Flag,
  FolderKanban,
  Pencil,
  Rocket,
  Shapes,
  Tag,
  UserRound,
  UserRoundPen,
} from "lucide-react";
import type { Field } from "@devidian/shared";
import type { ReactNode } from "react";
import { FieldTypeIcon } from "./fields/field-types.js";
import type { FieldKey, ViewChanges, ViewSettings } from "./view-settings.js";

export type FilterFieldId =
  | "completion"
  | "assignees"
  | "start"
  | "due"
  | "creators"
  | "created"
  | "changed"
  | "done"
  | "priorities"
  | "types"
  | "sprint"
  | "labels"
  | "projects";

export interface FilterField {
  id: FilterFieldId | FieldKey;
  label: string;
  icon: ReactNode;
  isSet: (settings: ViewSettings) => boolean;
  clear: ViewChanges;
  // Fields with one choice start on a sensible one; lists start empty until something is ticked.
  start?: ViewChanges;
  myTasksOnly?: boolean;
  // Set for a custom field, whose filter lives in the settings' fields.
  custom?: Field;
}

// Custom fields whose options or people can be ticked; the others filter on having a value.
export function hasFilterList(field: Field) {
  return ["single_select", "multi_select", "people"].includes(field.type);
}

export function customFilter(field: Field): FilterField {
  return {
    id: `field:${field.id}`,
    label: field.name,
    icon: <FieldTypeIcon type={field.type} />,
    isSet: (settings) => settings.fields?.[field.id] !== undefined,
    clear: {},
    custom: field,
  };
}

export const FILTER_FIELDS: FilterField[] = [
  {
    id: "completion",
    label: "Completion status",
    icon: <CircleCheck />,
    isSet: (settings) => settings.show !== "all",
    clear: { show: "all", done: undefined },
    start: { show: "incomplete" },
  },
  {
    id: "assignees",
    label: "Assignee",
    icon: <UserRound />,
    isSet: (settings) => settings.assignees !== undefined,
    clear: { assignees: undefined },
  },
  {
    id: "start",
    label: "Start date",
    icon: <CalendarPlus />,
    isSet: (settings) => settings.start !== undefined,
    clear: { start: undefined },
    start: { start: "this-week" },
  },
  {
    id: "due",
    label: "Due date",
    icon: <CalendarDays />,
    isSet: (settings) => settings.due !== undefined,
    clear: { due: undefined },
    start: { due: "this-week" },
  },
  {
    id: "creators",
    label: "Created by",
    icon: <UserRoundPen />,
    isSet: (settings) => settings.creators !== undefined,
    clear: { creators: undefined },
  },
  {
    id: "created",
    label: "Created on",
    icon: <Clock />,
    isSet: (settings) => settings.created !== undefined,
    clear: { created: undefined },
    start: { created: "week" },
  },
  {
    id: "changed",
    label: "Last changed",
    icon: <Pencil />,
    isSet: (settings) => settings.changed !== undefined,
    clear: { changed: undefined },
    start: { changed: "week" },
  },
  {
    id: "done",
    label: "Completed on",
    icon: <CircleCheckBig />,
    isSet: (settings) => settings.done !== undefined,
    clear: { done: undefined },
    start: { show: "completed", done: "week" },
  },
  {
    id: "priorities",
    label: "Priority",
    icon: <Flag />,
    isSet: (settings) => settings.priorities !== undefined,
    clear: { priorities: undefined },
  },
  {
    id: "types",
    label: "Task type",
    icon: <Shapes />,
    isSet: (settings) => settings.types !== undefined,
    clear: { types: undefined },
  },
  {
    id: "sprint",
    label: "Sprint",
    icon: <Rocket />,
    isSet: (settings) => settings.sprint !== undefined,
    clear: { sprint: undefined },
    start: { sprint: "current" },
  },
  {
    id: "labels",
    label: "Labels",
    icon: <Tag />,
    isSet: (settings) => settings.labels !== undefined,
    clear: { labels: undefined },
  },
  {
    id: "projects",
    label: "Project",
    icon: <FolderKanban />,
    isSet: (settings) => settings.projects !== undefined,
    clear: { projects: undefined },
    myTasksOnly: true,
  },
];
