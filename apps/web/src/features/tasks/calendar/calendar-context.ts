import type { Task } from "@devidian/shared";
import { createContext, useContext } from "react";
import type { Mark } from "./task-color.js";
import type { CalendarDrag } from "./use-calendar-drag.js";

export interface CalendarContextValue {
  today: string;
  weekends: boolean;
  // Whether the week view shows tasks on all of their days instead of only the last.
  spans: boolean;
  tasks: Task[];
  colorOf: (task: Task) => string | undefined;
  marksOf: (task: Task) => Mark[];
  drag: CalendarDrag;
  canAdd: boolean;
  // The day a new task is being typed on.
  addingOn?: string;
  startAdding: (day: string) => void;
  stopAdding: () => void;
  add: (title: string, day: string) => Promise<void>;
}

export const CalendarContext = createContext<CalendarContextValue | null>(null);

export function useCalendarContext() {
  const value = useContext(CalendarContext);
  if (!value) {
    throw new Error("useCalendarContext needs a CalendarContext provider");
  }
  return value;
}
