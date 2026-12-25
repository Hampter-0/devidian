import { canvasSchema } from "@devidian/shared";
import type { ClipboardEvent, KeyboardEvent } from "react";
import { z } from "zod";
import type { DrawingState } from "./use-drawing.js";

const MARK = "devidian/canvas";
const copiedSchema = z.object({ kind: z.literal(MARK), canvas: canvasSchema });

function isTyping(target: EventTarget) {
  return target instanceof HTMLElement && target.closest("input, textarea, [contenteditable]");
}

function copiedIn(text: string) {
  try {
    return copiedSchema.safeParse(JSON.parse(text)).data?.canvas;
  } catch {
    return undefined;
  }
}

interface KeysInput {
  state: DrawingState;
  editable: boolean;
  onEdit: (id: string) => void;
}

// What the keyboard does while the canvas has the focus and nobody is typing in it.
export function useCanvasKeys({ state, editable, onEdit }: KeysInput) {
  const shortcuts: Record<string, () => void> = {
    z: state.undo,
    "shift+z": state.redo,
    y: state.redo,
    a: state.selectAll,
    d: state.duplicate,
    g: state.group,
    "shift+g": state.ungroup,
  };

  function copy(event: ClipboardEvent) {
    const canvas = state.chosen();
    if (isTyping(event.target) || canvas.nodes.length === 0) {
      return false;
    }
    event.preventDefault();
    event.clipboardData.setData("text/plain", JSON.stringify({ kind: MARK, canvas }));
    return true;
  }

  if (!editable) {
    return {};
  }
  return {
    onKeyDown: (event: KeyboardEvent) => {
      if (isTyping(event.target)) {
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        state.remove();
        return;
      }
      const [only, ...others] = state.drawing.nodes.filter(({ selected }) => selected);
      if (event.key === "Enter" && only && others.length === 0) {
        event.preventDefault();
        onEdit(only.id);
        return;
      }
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }
      let key = event.key.toLowerCase();
      if (event.shiftKey) {
        key = `shift+${key}`;
      }
      const run = shortcuts[key];
      if (run) {
        event.preventDefault();
        run();
      }
    },
    onCopy: (event: ClipboardEvent) => {
      copy(event);
    },
    onCut: (event: ClipboardEvent) => {
      if (copy(event)) {
        state.remove();
      }
    },
    onPaste: (event: ClipboardEvent) => {
      const part = !isTyping(event.target) && copiedIn(event.clipboardData.getData("text/plain"));
      if (part) {
        event.preventDefault();
        state.paste(part);
      }
    },
  };
}
