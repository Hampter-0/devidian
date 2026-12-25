import { daysBetween } from "@devidian/shared";
import { useLayoutEffect, useRef } from "react";
import { addDays } from "../../../lib/iso-date.js";

const ROOM = 5;

// Keeps the same day at the left when the days or their width change, and starts near today.
export function useTimelineScroll(from: string, dayWidth: number, today: string) {
  const box = useRef<HTMLDivElement>(null);
  const day = useRef(addDays(today, -ROOM));

  useLayoutEffect(() => {
    if (box.current) {
      box.current.scrollLeft = daysBetween(from, day.current) * dayWidth;
    }
  }, [from, dayWidth]);

  function show(next: string) {
    day.current = next;
    if (box.current) {
      box.current.scrollLeft = daysBetween(from, next) * dayWidth;
    }
  }

  return {
    box,
    onScroll: () => {
      day.current = addDays(from, Math.round((box.current?.scrollLeft ?? 0) / dayWidth));
    },
    goToToday: () => {
      show(addDays(today, -ROOM));
    },
    move: (days: number) => {
      show(addDays(day.current, days));
    },
  };
}
