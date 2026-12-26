import { canvasSchema, type Canvas } from "@devidian/shared";
import { z } from "zod";

const MARK = "devidian/canvas";
const copiedSchema = z.object({ kind: z.literal(MARK), canvas: canvasSchema });

// A browser may keep the clipboard to itself, and then this still knows what was copied here.
let last = "";

export function remembered(text: string) {
  last = text;
  return text;
}

export const textOf = (canvas: Canvas) => remembered(JSON.stringify({ kind: MARK, canvas }));

export function canvasIn(text: string) {
  try {
    return copiedSchema.safeParse(JSON.parse(text)).data?.canvas;
  } catch {
    return undefined;
  }
}

export async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Pasting on a canvas works without it.
  }
}

export async function readClipboard() {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return last;
  }
}
