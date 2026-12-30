import { ICON_SIZE } from "@devidian/shared";

// Fits any image in the middle of a square PNG, as phones and browsers want an icon.
export async function squareIcon(file: Blob) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  // An SVG without a size of its own has none here.
  const width = image.naturalWidth || ICON_SIZE;
  const height = image.naturalHeight || ICON_SIZE;
  const scale = ICON_SIZE / Math.max(width, height);
  const x = (ICON_SIZE - width * scale) / 2;
  const y = (ICON_SIZE - height * scale) / 2;
  canvas.getContext("2d")?.drawImage(image, x, y, width * scale, height * scale);
  URL.revokeObjectURL(image.src);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      reject(new Error("The browser could not make a PNG"));
    }, "image/png");
  });
}
