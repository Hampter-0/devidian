import type { toPng } from "html-to-image";
import { loadImage } from "./load-image.js";
import { pdfPage } from "./pdf-page.js";

export type PictureType = "png" | "svg" | "pdf";

// The colour of the app behind a picture.
export const DARK = "#1c1c1c";

type Options = NonNullable<Parameters<typeof toPng>[1]>;

// Draws what is on the page; a PDF gets a photo of it.
export async function drawElement(element: HTMLElement, type: PictureType, options: Options) {
  const images = await import("html-to-image");
  return { png: images.toPng, svg: images.toSvg, pdf: images.toJpeg }[type](element, options);
}

export async function pictureFile(
  address: string,
  type: PictureType,
  size: { width: number; height: number },
) {
  const response = await fetch(address);
  if (type !== "pdf") {
    return response.blob();
  }
  const { naturalWidth: width, naturalHeight: height } = await loadImage(address);
  return pdfPage({ jpeg: await response.arrayBuffer(), width, height }, size);
}
