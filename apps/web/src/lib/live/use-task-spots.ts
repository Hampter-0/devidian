import { useEffect, useState } from "react";
import type { ShownPointer } from "./use-pointers.js";

const EVERY = 60;

export interface TaskSpot {
  visitor: ShownPointer;
  x: number;
  y: number;
}

// Where a pointer on a task is on this screen. Behind something else or scrolled away it is nowhere.
function spotOf(visitor: ShownPointer): TaskSpot[] {
  const { task, x: across, y: down } = visitor.at;
  if (!task) {
    return [];
  }
  for (const element of document.querySelectorAll(`[data-task="${CSS.escape(task)}"]`)) {
    const box = element.getBoundingClientRect();
    const x = Math.round(box.left + across * box.width);
    const y = Math.round(box.top + down * box.height);
    if (element.contains(document.elementFromPoint(x, y))) {
      return [{ visitor, x, y }];
    }
  }
  return [];
}

function isSame(before: TaskSpot[], after: TaskSpot[]) {
  return (
    before.length === after.length &&
    before.every((spot, index) => {
      const other = after[index];
      return other?.visitor === spot.visitor && other.x === spot.x && other.y === spot.y;
    })
  );
}

// Follows the tasks around, as they move when someone scrolls, drags or sorts them.
export function useTaskSpots(pointers: ShownPointer[]) {
  const [spots, setSpots] = useState<TaskSpot[]>([]);
  useEffect(() => {
    if (pointers.length === 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      const next = pointers.flatMap(spotOf);
      setSpots((before) => {
        if (isSame(before, next)) {
          return before;
        }
        return next;
      });
    }, EVERY);
    return () => {
      clearInterval(timer);
    };
  }, [pointers]);
  const there = new Set(pointers.map(({ id }) => id));
  return spots.filter(({ visitor }) => there.has(visitor.id));
}
