import type { Legend } from "./legend.js";
import { wordsSize } from "./measure.js";
import type { Area } from "./scene.js";

export const LEGEND = { row: 26, room: 8 };
const OFF = 24;

// Next to the diagram, on the side that its position names.
export function legendArea({ position, items }: Legend, scene: Area): Area {
  const words = items.map(({ label }) => {
    return wordsSize(label, {
      label,
      fill: "pastel",
      effect: "plain",
      font: "clean",
      pixels: 12,
      wrap: false,
    }).width;
  });
  const width = Math.max(0, ...words) + 72;
  const height = items.length * LEGEND.row + 2 * LEGEND.room + 2;
  let x = scene.x + (scene.width - width) / 2;
  let y = scene.y + (scene.height - height) / 2;
  if (position.endsWith("left")) {
    x = scene.x - width - OFF;
  }
  if (position.endsWith("right")) {
    x = scene.x + scene.width + OFF;
  }
  if (position.startsWith("top")) {
    y = scene.y;
  }
  if (position.startsWith("bottom")) {
    y = scene.y + scene.height - height;
  }
  if (position === "top") {
    y = scene.y - height - OFF;
  }
  if (position === "bottom") {
    y = scene.y + scene.height + OFF;
  }
  return { x, y, width, height };
}
