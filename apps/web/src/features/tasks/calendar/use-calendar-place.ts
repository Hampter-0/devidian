import { useState } from "react";
import { addDays } from "../../../lib/iso-date.js";
import { weekStart } from "../task-dates.js";
import { firstWeekFor, monthOf, monthOfWeek, plusMonths } from "./calendar-days.js";

export type Zoom = "month" | "week";

// Where the calendar is: the month it names, the week on top and whether it shows months or weeks.
export function useCalendarPlace(today: string, zoom: Zoom) {
  const [month, setMonth] = useState(monthOf(today));
  // Changing the turn opens the month view anew, also when it scrolled away from the same week.
  const [top, setTop] = useState({ week: firstWeekFor(today), turn: 0 });
  const [week, setWeek] = useState(weekStart(today));

  function openMonth(next: string, first: string) {
    setMonth(next);
    setTop({ week: first, turn: top.turn + 1 });
  }

  function goTo(day: string) {
    setWeek(weekStart(day));
    openMonth(monthOf(day), firstWeekFor(day));
  }

  function move(by: 1 | -1) {
    if (zoom === "week") {
      setWeek(addDays(week, by * 7));
      return;
    }
    const next = plusMonths(month, by);
    openMonth(next, weekStart(next));
  }

  // The other zoom opens where this one is, on today when that is in sight.
  function changeZoom(next: Zoom) {
    if (next === "month" && week !== weekStart(today)) {
      openMonth(monthOfWeek(week), week);
      return;
    }
    if (next === "month" || month === monthOf(today)) {
      goTo(today);
      return;
    }
    setWeek(weekStart(month));
  }

  function named() {
    if (zoom === "week") {
      return monthOfWeek(week);
    }
    return month;
  }

  return { month, setMonth, top, week, named: named(), move, goTo, changeZoom };
}

export type CalendarPlace = ReturnType<typeof useCalendarPlace>;
