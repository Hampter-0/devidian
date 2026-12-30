import type { Spot } from "./page-spots.js";

// How long it takes to get most of the way, in milliseconds.
const PACE = 70;
// Coming back after longer than this it starts where it is now, instead of flying there.
const FORGOTTEN = 400;

interface Seen {
  told: object;
  target: Spot;
  shown: Spot;
  time: number;
}

// Moves smoothly to where a pointer is told to be. When only the page moves under it, such as
// when you scroll, it stays on its place there.
export function createGlide() {
  let last: Seen | undefined;

  return (told: object, target: Spot, time: number): Spot => {
    if (!last || time - last.time > FORGOTTEN) {
      last = { told, target, shown: target, time };
      return target;
    }
    let { x, y } = last.shown;
    if (last.told === told) {
      x += target.x - last.target.x;
      y += target.y - last.target.y;
    }
    const step = 1 - Math.exp(-(time - last.time) / PACE);
    const shown = { x: x + (target.x - x) * step, y: y + (target.y - y) * step };
    last = { told, target, shown, time };
    return shown;
  };
}
