import { useLayoutEffect, useRef, useState } from "react";
import { addDays } from "../../../lib/iso-date.js";
import { monthOfWeek, weeksFrom } from "./calendar-days.js";

const BEFORE = 6;
const AROUND = 20;
const MORE = 8;
// How close to either end more weeks are added.
const NEAR = 500;

function rowsOf(scroller: HTMLElement) {
  return [...scroller.querySelectorAll<HTMLElement>("[data-week]")];
}

// The height of the weekday names, which stay on top.
function headOf(scroller: HTMLElement) {
  return scroller.querySelector<HTMLElement>("[data-weekdays]")?.offsetHeight ?? 0;
}

// Scrolls through the weeks without an end: it starts at one and adds more on either side.
export function useMonthScroll(start: string, onMonth: (month: string) => void) {
  const scroller = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(() => weeksFrom(addDays(start, -7 * BEFORE), AROUND));
  const heightBefore = useRef(0);
  const [first = start] = weeks;

  useLayoutEffect(() => {
    const box = scroller.current;
    const row = box && rowsOf(box).find(({ dataset }) => dataset.week === start);
    if (row) {
      box.scrollTop = row.offsetTop - headOf(box);
    }
  }, [start]);

  // Weeks added on top push the rest down, so the view moves along.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (box && heightBefore.current > 0) {
      box.scrollTop += box.scrollHeight - heightBefore.current;
    }
    heightBefore.current = 0;
  }, [first]);

  function onScroll() {
    const box = scroller.current;
    if (!box) {
      return;
    }
    const top = box.scrollTop + headOf(box) - 8;
    const week = rowsOf(box).find(({ offsetTop }) => offsetTop >= top)?.dataset.week;
    if (week) {
      onMonth(monthOfWeek(week));
    }
    if (box.scrollTop < NEAR && heightBefore.current === 0) {
      heightBefore.current = box.scrollHeight;
      setWeeks([...weeksFrom(addDays(first, -7 * MORE), MORE), ...weeks]);
      return;
    }
    if (box.scrollHeight - box.scrollTop - box.clientHeight < NEAR) {
      setWeeks([...weeks, ...weeksFrom(addDays(weeks.at(-1) ?? start, 7), MORE)]);
    }
  }

  return { scroller, weeks, onScroll };
}
