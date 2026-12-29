import { androidBridge, isAndroidApp } from "./android-app.js";

// Long enough for a browser that asks where to save it.
const KEPT = 60_000;

async function toBase64(file: Blob) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";
  for (let start = 0; start < bytes.length; start += 8192) {
    text += String.fromCharCode(...bytes.subarray(start, start + 8192));
  }
  return btoa(text);
}

// Saves something the page made itself. The Android app can't download that like a browser does.
export async function saveFile(file: Blob, name: string) {
  if (isAndroidApp()) {
    const { devidian } = await androidBridge();
    await devidian.saveFile({ name, type: file.type, data: await toBase64(file) });
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, KEPT);
}
