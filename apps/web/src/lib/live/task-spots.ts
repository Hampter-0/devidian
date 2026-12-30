import type { LivePointer } from "@devidian/shared";

type TaskPointer = NonNullable<LivePointer>;

export interface Spot {
  x: number;
  y: number;
}

const copiesOf = (area: Element, task: string) => [
  ...area.querySelectorAll(`[data-task="${CSS.escape(task)}"]`),
];

const viewNow = () => window.location.pathname.split("/").at(-1);

// The part of a box that isn't scrolled away; undefined when all of it is.
function visiblePart(element: Element, area: Element) {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let around = element.parentElement; around; around = around.parentElement) {
    if (getComputedStyle(around).overflow !== "visible") {
      const box = around.getBoundingClientRect();
      left = Math.max(left, box.left);
      top = Math.max(top, box.top);
      right = Math.min(right, box.right);
      bottom = Math.min(bottom, box.bottom);
    }
    if (left >= right || top >= bottom) {
      return undefined;
    }
    if (around === area) {
      break;
    }
  }
  return { left, top, right, bottom };
}

function distanceTo(element: Element, { x, y }: Spot) {
  const box = element.getBoundingClientRect();
  const across = Math.max(box.left - x, 0, x - box.right);
  const down = Math.max(box.top - y, 0, y - box.bottom);
  return Math.hypot(across, down);
}

// The task that is under the pointer, or else the one closest to it.
function nearestTask(area: Element, target: Element, spot: Spot) {
  const under = target.closest("[data-task]");
  if (under) {
    return under;
  }
  const panel = target.closest("aside");
  const byDistance = [...area.querySelectorAll("[data-task]")]
    .filter((task) => task.closest("aside") === panel)
    .map((task) => ({ task, distance: distanceTo(task, spot) }))
    .sort((one, other) => one.distance - other.distance);
  return byDistance.find(({ task }) => visiblePart(task, area))?.task;
}

// Where you point, told from the task that is there.
export function pointerAt(area: Element, spot: Spot): LivePointer {
  const target = document.elementFromPoint(spot.x, spot.y);
  if (!target || !area.contains(target)) {
    return null;
  }
  const element = nearestTask(area, target, spot);
  const task = element?.getAttribute("data-task");
  if (!element || !task) {
    return null;
  }
  const box = element.getBoundingClientRect();
  return {
    task,
    copy: copiesOf(area, task).indexOf(element),
    view: viewNow(),
    x: (spot.x - box.left) / box.width,
    y: (spot.y - box.top) / box.height,
  };
}

const inside = (part: number) => Math.min(1, Math.max(0, part));

// Where that is on this screen; undefined when it is scrolled away or behind something.
export function spotOf(area: Element, at: TaskPointer): Spot | undefined {
  const copies = copiesOf(area, at.task ?? "");
  const wanted = copies[at.copy ?? 0];
  const element = [wanted, ...copies].find((one) => one && visiblePart(one, area));
  if (!element) {
    return undefined;
  }
  let { x, y } = at;
  if (at.view !== viewNow() || element !== wanted) {
    // What is around the task is different here.
    x = inside(x);
    y = inside(y);
  }
  const box = element.getBoundingClientRect();
  const spot = { x: box.left + x * box.width, y: box.top + y * box.height };
  const top = document.elementFromPoint(spot.x, spot.y);
  if (!top || !area.contains(top) || top.closest("aside") !== element.closest("aside")) {
    return undefined;
  }
  return spot;
}
