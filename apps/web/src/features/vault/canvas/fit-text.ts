import type { CanvasNode } from "@devidian/shared";
import { textStyle } from "./canvas-text.js";
import type { NewNode } from "./new-items.js";

type TextItem = Extract<CanvasNode, { kind: "text" }>;
type NewText = Extract<NewNode, { kind: "text" }>;

const ROOM = { x: 14, y: 8 };

function measured(item: NewText, width?: number) {
  const box = document.createElement("div");
  Object.assign(box.style, textStyle(item), {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    width: "max-content",
    fontSize: `${String(textStyle(item).fontSize)}px`,
  });
  if (width !== undefined) {
    box.style.width = `${String(width - ROOM.x)}px`;
  }
  // An empty last line counts too.
  box.textContent = `${item.text}\u200b`;
  document.body.append(box);
  const size = { width: box.offsetWidth + ROOM.x, height: box.offsetHeight + ROOM.y };
  box.remove();
  return size;
}

// Text is as big as its words, until someone makes it narrower or wider: then only as high.
export function withFit(before: TextItem, after: TextItem): TextItem {
  const wasFitting = before.text === "" || Math.abs(measured(before).width - before.width) <= 2;
  if (wasFitting) {
    return { ...after, ...measured(after) };
  }
  return { ...after, height: measured(after, after.width).height };
}

const WIDEST = 480;

// Something new, which starts a new line where it gets too wide.
export function fittingText(item: NewText): NewText {
  const size = measured(item);
  if (size.width <= WIDEST) {
    return { ...item, ...size };
  }
  return { ...item, ...measured(item, WIDEST) };
}
