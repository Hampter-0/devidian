import { boundsOf, chosenIds, type Drawing } from "./canvas-model.js";

const ROOM = 40;
const BACKGROUND = "#1c1c1c";
// Browsers refuse pictures that are much bigger.
const LONGEST = 8000;
// Handles and frames are only for the screen.
const SCREEN_ONLY = ["react-flow__handle", "react-flow__resize-control", "canvas-screen-only"];

export type PictureType = "png" | "svg";

// What of the drawing goes in the picture: everything, or what is selected and the lines in it.
function partOf(drawing: Drawing, onlyChosen: boolean) {
  if (!onlyChosen) {
    return drawing;
  }
  const ids = chosenIds(drawing);
  return {
    nodes: drawing.nodes.filter(({ id }) => ids.has(id)),
    edges: drawing.edges.filter(
      ({ selected, source, target }) => selected === true || (ids.has(source) && ids.has(target)),
    ),
  };
}

async function drawPicture(
  root: HTMLElement,
  drawing: Drawing,
  type: PictureType,
  onlyChosen: boolean,
) {
  const viewport = root.querySelector<HTMLElement>(".react-flow__viewport");
  const part = partOf(drawing, onlyChosen);
  if (!viewport || part.nodes.length === 0) {
    return undefined;
  }
  const { toPng, toSvg } = await import("html-to-image");
  const box = boundsOf(part.nodes, drawing.nodes);
  const width = Math.ceil(box.width + 2 * ROOM);
  const height = Math.ceil(box.height + 2 * ROOM);
  const ids = new Set([...part.nodes, ...part.edges].map(({ id }) => id));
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
    filter: (node: HTMLElement) => {
      if (!(node instanceof Element)) {
        return true;
      }
      const id = node.getAttribute("data-id");
      if (id !== null && !ids.has(id)) {
        return false;
      }
      return !SCREEN_ONLY.some((name) => node.classList.contains(name));
    },
  };
  return { png: toPng, svg: toSvg }[type](viewport, options);
}

export async function savePicture(
  root: HTMLElement,
  drawing: Drawing,
  name: string,
  type: PictureType,
  onlyChosen: boolean,
) {
  const address = await drawPicture(root, drawing, type, onlyChosen);
  if (!address) {
    return;
  }
  const link = document.createElement("a");
  link.download = `${name}.${type}`;
  link.href = address;
  link.click();
}

export async function copyPicture(root: HTMLElement, drawing: Drawing, type: PictureType) {
  const address = await drawPicture(root, drawing, type, true);
  if (!address) {
    return;
  }
  const picture = await fetch(address);
  if (type === "svg") {
    await navigator.clipboard.writeText(await picture.text());
    return;
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": await picture.blob() })]);
}
