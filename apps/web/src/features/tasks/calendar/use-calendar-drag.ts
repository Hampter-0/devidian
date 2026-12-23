import type { Task } from "@devidian/shared";
import { useState, type DragEvent } from "react";
import type { DateChanges, Side } from "../dates/date-changes.js";
import { movedTo, spanOf, stretchedTo } from "./calendar-dates.js";

interface Held {
  // The one under the pointer, and all that move along.
  task: Task;
  tasks: Task[];
  // The day it was picked up by.
  day: string;
  // Set when only one end is pulled.
  side?: Side;
}

function changesFor(task: Task, { side, day }: Held, over: string) {
  if (side) {
    return stretchedTo(task, side, over);
  }
  return movedTo(task, day, over);
}

function isSame(task: Task, changes: DateChanges) {
  return Object.entries(changes).every(([key, value]) => task[key as keyof DateChanges] === value);
}

// The day of the column the pointer is in.
function dayUnder(event: DragEvent, days: string[]) {
  const box = event.currentTarget.getBoundingClientRect();
  const column = Math.floor(((event.clientX - box.left) / box.width) * days.length);
  return days[Math.min(days.length - 1, Math.max(0, column))];
}

export function useCalendarDrag(onDrop: (task: Task, changes: DateChanges) => void) {
  const [held, setHeld] = useState<Held>();
  const [over, setOver] = useState<string>();

  function end() {
    setHeld(undefined);
    setOver(undefined);
  }

  function landing() {
    if (!held || !over) {
      return undefined;
    }
    return spanOf({ ...held.task, ...changesFor(held.task, held, over) });
  }
  const span = landing();

  return {
    isHeld: (task: Task) => held?.tasks.some(({ id }) => id === task.id) ?? false,
    // Whether the task would take this day when it is let go now.
    lands: (day: string) => span !== undefined && span.start <= day && day <= span.end,
    start: (event: DragEvent, item: Held) => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "");
      setHeld(item);
    },
    end,
    // For a box whose columns are these days.
    dropOn: (days: string[]) => ({
      onDragOver: (event: DragEvent) => {
        if (!held) {
          return;
        }
        event.preventDefault();
        setOver(dayUnder(event, days));
      },
      onDrop: (event: DragEvent) => {
        const day = dayUnder(event, days);
        if (!held || !day) {
          return;
        }
        event.preventDefault();
        for (const task of held.tasks) {
          const changes = changesFor(task, held, day);
          if (!isSame(task, changes)) {
            onDrop(task, changes);
          }
        }
        end();
      },
    }),
  };
}

export type CalendarDrag = ReturnType<typeof useCalendarDrag>;
