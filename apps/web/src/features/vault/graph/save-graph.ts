import type { PictureType } from "../../../lib/pictures/picture-file.js";
import { saveElement } from "../../../lib/pictures/save-element.js";

const ROOM = 40;

// Saves all of the graph with every name in it, however far the screen is zoomed in or out.
export async function saveGraph(svg: SVGSVGElement, name: string, type: PictureType) {
  const holder = document.createElement("div");
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const world = copy.querySelector<SVGGElement>("[data-world]");
  if (!world) {
    return;
  }
  // Off the screen, as it has to be on the page to be measured and drawn.
  holder.style.cssText = "position:fixed;top:0;left:-20000px";
  copy.removeAttribute("data-far");
  copy.style.position = "static";
  copy.style.display = "block";
  copy.style.fontSize = "11px";
  holder.append(copy);
  document.body.append(holder);
  try {
    const box = world.getBBox();
    copy.style.width = `${String(Math.ceil(box.width) + 2 * ROOM)}px`;
    copy.style.height = `${String(Math.ceil(box.height) + 2 * ROOM)}px`;
    world.setAttribute("transform", `translate(${String(ROOM - box.x)},${String(ROOM - box.y)})`);
    await saveElement(holder, name, type);
  } finally {
    holder.remove();
  }
}
