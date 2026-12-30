import { saveFile } from "../save-file.js";
import { DARK, drawElement, pictureFile, type PictureType } from "./picture-file.js";

const SCALE = 2;
// Browsers refuse pictures that are much bigger.
const LONGEST = 8000;

// Saves a part of the page as a picture, without what has data-screen-only on it.
export async function saveElement(element: HTMLElement, name: string, type: PictureType) {
  const { offsetWidth: width, offsetHeight: height } = element;
  const address = await drawElement(element, type, {
    width,
    height,
    backgroundColor: DARK,
    pixelRatio: Math.min(SCALE, LONGEST / Math.max(width, height)),
    filter: (node) => !(node instanceof Element && node.hasAttribute("data-screen-only")),
  });
  await saveFile(await pictureFile(address, type, { width, height }), `${name}.${type}`);
}
