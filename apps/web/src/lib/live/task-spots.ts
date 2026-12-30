import type { LivePointer } from "@devidian/shared";
import {
  elementUnder,
  isUnderMenu,
  nearest,
  partOf,
  placeIn,
  visiblePart,
  type Spot,
} from "./page-spots.js";

type TaskPointer = NonNullable<LivePointer>;

const copiesOf = (area: Element, task: string) => [
  ...area.querySelectorAll(`[data-task="${CSS.escape(task)}"]`),
];

const viewNow = () => window.location.pathname.split("/").at(-1);

// In an opened task everything has its own height on every screen, so it is told from the
// nearest part of it.
function pointerInDetails(details: Element, spot: Spot, target?: Element): LivePointer {
  const parts = [...details.querySelectorAll("[data-part]")];
  const element = target?.closest("[data-part]") ?? nearest(parts, details, spot);
  const task = details.getAttribute("data-details");
  const part = element?.getAttribute("data-part");
  if (!element || !task || !part) {
    return null;
  }
  return { task, part, ...partOf(element, spot) };
}

// The task that is under the pointer, or else the one closest to it.
function nearestTask(area: Element, spot: Spot, target?: Element) {
  const panel = target?.closest("aside") ?? null;
  const tasks = [...area.querySelectorAll("[data-task]")].filter(
    (task) => task.closest("aside") === panel,
  );
  return target?.closest("[data-task]") ?? nearest(tasks, area, spot);
}

// Where you point, told from the task that is there.
export function pointerAt(area: Element, spot: Spot): LivePointer {
  const target = elementUnder(area, spot);
  const opened = target?.closest("[data-details]") ?? area.querySelector("[data-details]");
  if (opened && (opened.contains(target ?? null) || isUnderMenu(opened, spot))) {
    return pointerInDetails(opened, spot, target);
  }
  if (!target && !isUnderMenu(area, spot)) {
    return null;
  }
  const element = nearestTask(area, spot, target);
  const task = element?.getAttribute("data-task");
  if (!element || !task) {
    return null;
  }
  return {
    task,
    copy: copiesOf(area, task).indexOf(element),
    view: viewNow(),
    ...partOf(element, spot),
  };
}

const inside = (part: number) => Math.min(1, Math.max(0, part));

// Where it is in the opened task, when you have that open too.
function spotInDetails(area: Element, at: TaskPointer): Spot | undefined {
  const details = area.querySelector(`[data-details="${CSS.escape(at.task ?? "")}"]`);
  const part = details?.querySelector(`[data-part="${CSS.escape(at.part ?? "")}"]`);
  if (!details || !part || !visiblePart(part, area)) {
    return undefined;
  }
  const spot = placeIn(part, at);
  const top = elementUnder(details, spot);
  if (!top) {
    return (isUnderMenu(details, spot) && spot) || undefined;
  }
  // Another part can be over it, such as the bar to write a comment in.
  const covered = !part.contains(top) && top.closest("[data-part]");
  if (covered && inside(at.y) === at.y) {
    return undefined;
  }
  return spot;
}

// Where that is on this screen; undefined when it is scrolled away or behind something.
export function spotOf(area: Element, at: TaskPointer): Spot | undefined {
  const opened = at.part && spotInDetails(area, at);
  if (opened) {
    return opened;
  }
  const copies = copiesOf(area, at.task ?? "");
  const wanted = copies[at.copy ?? 0];
  const element = [wanted, ...copies].find((one) => one && visiblePart(one, area));
  if (!element) {
    return undefined;
  }
  let { x, y } = at;
  if (at.part || at.view !== viewNow() || element !== wanted) {
    // What is around the task is different here.
    x = inside(x);
    y = inside(y);
  }
  const spot = placeIn(element, { x, y });
  const top = elementUnder(area, spot);
  if (!top) {
    return (isUnderMenu(area, spot) && spot) || undefined;
  }
  if (top.closest("aside") !== element.closest("aside")) {
    return undefined;
  }
  return spot;
}
