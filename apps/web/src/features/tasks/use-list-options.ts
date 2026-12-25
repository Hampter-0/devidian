import { useState } from "react";
import { z } from "zod";

export const LIST_COLUMNS = [
  "assignees",
  "due",
  "collaborators",
  "priority",
  "estimate",
  "labels",
  "projects",
  "visibility",
] as const;
export type ListColumn = (typeof LIST_COLUMNS)[number];

interface ColumnRules {
  myTasks: boolean;
  // Tasks of every project, whoever they are for.
  across: boolean;
  sprints: boolean;
}

// Everything in My tasks is yours, so it shows who follows along instead of the assignee.
// Estimates get a column where sprints are planned.
export function builtInColumns({ myTasks, across, sprints }: ColumnRules): ListColumn[] {
  if (across) {
    return ["assignees", "due", "priority", "labels", "projects"];
  }
  if (myTasks) {
    return LIST_COLUMNS.filter((column) => column !== "assignees" && column !== "estimate");
  }
  if (sprints) {
    return ["assignees", "due", "estimate", "priority", "labels"];
  }
  return ["assignees", "due", "priority", "labels"];
}

// A custom field's column.
export type FieldColumn = `field:${string}`;
export type Column = ListColumn | FieldColumn;

export function fieldColumn(fieldId: string): FieldColumn {
  return `field:${fieldId}`;
}

export function fieldIdOf(column: Column) {
  if (!column.startsWith("field:")) {
    return undefined;
  }
  return column.slice("field:".length);
}

const calendarSchema = z.object({
  zoom: z.enum(["month", "week"]).catch("month"),
  weekends: z.boolean().catch(true),
  spans: z.boolean().catch(true),
  // What tasks are coloured by; empty until someone chooses.
  color: z.string().catch(""),
});
type CalendarLook = z.infer<typeof calendarSchema>;

const CALENDAR: CalendarLook = { zoom: "month", weekends: true, spans: true, color: "" };

export const TIMELINE_ZOOMS = ["weeks", "months", "quarters"] as const;
export type TimelineZoom = (typeof TIMELINE_ZOOMS)[number];

const optionsSchema = z.object({
  hidden: z.array(z.string()).catch([]),
  subtasksExpanded: z.boolean().catch(false),
  // Folded sections and groups by id.
  folded: z.array(z.string()).catch([]),
  hideEmpty: z.boolean().catch(false),
  calendar: calendarSchema.catch(CALENDAR),
  timelineZoom: z.enum(TIMELINE_ZOOMS).catch("weeks"),
});
export type ListOptions = z.infer<typeof optionsSchema>;

const DEFAULTS: ListOptions = {
  hidden: [],
  subtasksExpanded: false,
  folded: [],
  hideEmpty: false,
  calendar: CALENDAR,
  timelineZoom: "weeks",
};

function read(key: string): ListOptions {
  try {
    const parsed = optionsSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // A broken saved value falls back to the defaults.
  }
  return DEFAULTS;
}

function toggled(hidden: string[], column: Column) {
  if (hidden.includes(column)) {
    return hidden.filter((item) => item !== column);
  }
  return [...hidden, column];
}

// Which columns a list shows, what is folded and whether subtasks start open; saved in this browser per list.
export function useListOptions(name: string) {
  const key = `devidian:list-options:${name}`;
  const [options, setOptions] = useState(() => read(key));

  function change(changes: Partial<ListOptions>) {
    const next = { ...options, ...changes };
    setOptions(next);
    localStorage.setItem(key, JSON.stringify(next));
  }

  return {
    ...options,
    toggleColumn: (column: Column) => {
      change({ hidden: toggled(options.hidden, column) });
    },
    setSubtasksExpanded: (subtasksExpanded: boolean) => {
      change({ subtasksExpanded });
    },
    setFolded: (folded: string[]) => {
      change({ folded });
    },
    setHideEmpty: (hideEmpty: boolean) => {
      change({ hideEmpty });
    },
    setTimelineZoom: (timelineZoom: TimelineZoom) => {
      change({ timelineZoom });
    },
    setCalendar: (calendar: Partial<CalendarLook>) => {
      change({ calendar: { ...options.calendar, ...calendar } });
    },
  };
}

export type ListOptionsState = ReturnType<typeof useListOptions>;
