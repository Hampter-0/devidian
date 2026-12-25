import { boundsOf, type FlowNode } from "./canvas-model.js";

const ROOM = 40;
const BACKGROUND = "#1c1c1c";
// Browsers refuse pictures that are much bigger.
const LONGEST = 8000;

// Saves everything on the canvas as a picture, whatever part of it is on the screen.
export async function exportImage(
  root: HTMLElement,
  nodes: FlowNode[],
  name: string,
  type: "png" | "svg",
) {
  const viewport = root.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewport || nodes.length === 0) {
    return;
  }
  const { toPng, toSvg } = await import("html-to-image");
  const box = boundsOf(nodes, nodes);
  const width = Math.ceil(box.width + 2 * ROOM);
  const height = Math.ceil(box.height + 2 * ROOM);
  const options = {
    width,
    height,
    backgroundColor: BACKGROUND,
    pixelRatio: Math.min(2, LONGEST / Math.max(width, height)),
    style: {
      width: `${String(width)}px`,
      height: `${String(height)}px`,
      transform: `translate(${String(ROOM - box.x)}px, ${String(ROOM - box.y)}px)`,
    },
    // The handles to pull and connect are only for the screen.
    filter: (node: HTMLElement) =>
      !["react-flow__handle", "react-flow__resize-control"].some((part) =>
        (node as Partial<HTMLElement>).classList?.contains(part),
      ),
  };
  const draw = { png: toPng, svg: toSvg }[type];
  const link = document.createElement("a");
  link.download = `${name}.${type}`;
  link.href = await draw(viewport, options);
  link.click();
}
