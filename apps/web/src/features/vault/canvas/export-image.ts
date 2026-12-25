import { boundsOf, chosenIds, type Drawing } from "./canvas-model.js";
import { withLight } from "./light-picture.js";
import { loadImage } from "./load-image.js";
import { pdfPage } from "./pdf-page.js";

const ROOM = 40;
const DARK = "#1c1c1c";
const WHITE = "#ffffff";
// Browsers refuse pictures that are much bigger.
const LONGEST = 8000;
// Handles and frames are only for the screen.
const SCREEN_ONLY = ["react-flow__handle", "react-flow__resize-control", "canvas-screen-only"];

export interface PictureOptions {
  type: "png" | "svg" | "pdf";
  scale: number;
  background: boolean;
  light: boolean;
  onlyChosen: boolean;
}

export const USUAL_PICTURE: PictureOptions = {
  type: "png",
  scale: 2,
  background: true,
  light: false,
  onlyChosen: false,
};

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

function backgroundOf({ type, background, light }: PictureOptions) {
  if (!background && type !== "pdf") {
    return undefined;
  }
  if (light) {
    return WHITE;
  }
  return DARK;
}

async function drawPicture(root: HTMLElement, drawing: Drawing, picture: PictureOptions) {
  const viewport = root.querySelector<HTMLElement>(".react-flow__viewport");
  const part = partOf(drawing, picture.onlyChosen);
  if (!viewport || part.nodes.length === 0) {
    return undefined;
  }
  const { toJpeg, toPng, toSvg } = await import("html-to-image");
  const box = boundsOf(part.nodes, drawing.nodes);
  const width = Math.ceil(box.width + 2 * ROOM);
  const height = Math.ceil(box.height + 2 * ROOM);
  const ids = new Set([...part.nodes, ...part.edges].map(({ id }) => id));
  const options = {
    width,
    height,
    backgroundColor: backgroundOf(picture),
    pixelRatio: Math.min(picture.scale, LONGEST / Math.max(width, height)),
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
  const make = (element: HTMLElement) =>
    ({ png: toPng, svg: toSvg, pdf: toJpeg })[picture.type](element, options);
  let address: string;
  if (picture.light) {
    address = await withLight(viewport, make);
  } else {
    address = await make(viewport);
  }
  return { address, width, height };
}

type Drawn = NonNullable<Awaited<ReturnType<typeof drawPicture>>>;

async function pdfOf({ address, width, height }: Drawn) {
  const { naturalWidth, naturalHeight } = await loadImage(address);
  const response = await fetch(address);
  const jpeg = await response.arrayBuffer();
  return pdfPage({ jpeg, width: naturalWidth, height: naturalHeight }, { width, height });
}

function download(address: string, name: string) {
  const link = document.createElement("a");
  link.download = name;
  link.href = address;
  link.click();
}

export async function savePicture(
  root: HTMLElement,
  drawing: Drawing,
  name: string,
  picture: PictureOptions,
) {
  const drawn = await drawPicture(root, drawing, picture);
  if (!drawn) {
    return;
  }
  if (picture.type !== "pdf") {
    download(drawn.address, `${name}.${picture.type}`);
    return;
  }
  const address = URL.createObjectURL(await pdfOf(drawn));
  download(address, `${name}.pdf`);
  setTimeout(() => {
    URL.revokeObjectURL(address);
  }, 60_000);
}

export async function copyPicture(root: HTMLElement, drawing: Drawing, type: "png" | "svg") {
  const drawn = await drawPicture(root, drawing, { ...USUAL_PICTURE, type, onlyChosen: true });
  if (!drawn) {
    return;
  }
  const picture = await fetch(drawn.address);
  if (type === "svg") {
    await navigator.clipboard.writeText(await picture.text());
    return;
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": await picture.blob() })]);
}
