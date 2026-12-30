export interface Spot {
  x: number;
  y: number;
}

function contains(element: Element, { x, y }: Spot) {
  const box = element.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

// What is there in this area, also with a menu or a window over it.
export const elementUnder = (area: Element, { x, y }: Spot) =>
  document.elementsFromPoint(x, y).find((element) => area.contains(element));

// An open menu can take the page away from the mouse, and then nothing is found under it.
export const isUnderMenu = (area: Element, spot: Spot) =>
  document.body.style.pointerEvents === "none" && contains(area, spot);

// The part of a box that isn't scrolled away; undefined when all of it is.
export function visiblePart(element: Element, area: Element) {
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
    if (around === area || around.tagName === "ASIDE") {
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

export function nearest(elements: Element[], area: Element, spot: Spot) {
  return elements
    .map((element) => ({ element, distance: distanceTo(element, spot) }))
    .sort((one, other) => one.distance - other.distance)
    .find(({ element }) => visiblePart(element, area))?.element;
}

// As a part of its width and height.
export function partOf(element: Element, spot: Spot): Spot {
  const box = element.getBoundingClientRect();
  return { x: (spot.x - box.left) / box.width, y: (spot.y - box.top) / box.height };
}

export function placeIn(element: Element, { x, y }: Spot): Spot {
  const box = element.getBoundingClientRect();
  return { x: box.left + x * box.width, y: box.top + y * box.height };
}
