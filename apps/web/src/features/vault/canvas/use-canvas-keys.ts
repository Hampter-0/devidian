import type { ClipboardEvent, KeyboardEvent } from "react";
import { textOf } from "./canvas-clipboard.js";
import type { CanvasActions } from "./use-canvas-actions.js";
import type { DrawingState } from "./use-drawing.js";

function isTyping(target: EventTarget) {
  return target instanceof HTMLElement && target.closest("input, textarea, [contenteditable]");
}

const SIGNS: Record<string, string> = { ">": ".", "<": ",", "{": "[", "}": "]", "|": "\\" };

// Such as "ctrl+shift+g". Shift turns a digit into a sign, which differs per keyboard.
export function comboOf(
  event: Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">,
) {
  let key = event.key.toLowerCase();
  key = SIGNS[key] ?? key;
  if (event.shiftKey && /^Digit\d$/.test(event.code)) {
    key = event.code.slice(5);
  }
  if (event.altKey && /^Key[A-Z]$/.test(event.code)) {
    key = event.code.slice(3).toLowerCase();
  }
  const held = [
    { name: "ctrl", down: event.ctrlKey || event.metaKey },
    { name: "shift", down: event.shiftKey },
    { name: "alt", down: event.altKey },
  ];
  return [...held.filter(({ down }) => down).map(({ name }) => name), key].join("+");
}

interface KeysInput {
  state: DrawingState;
  actions: CanvasActions;
  commands: Record<string, () => unknown>;
  editable: boolean;
}

// What the keyboard does while the canvas has the focus and nobody is typing in it.
export function useCanvasKeys({ state, actions, commands, editable }: KeysInput) {
  function onKeyDown(event: KeyboardEvent) {
    if (isTyping(event.target)) {
      return;
    }
    const combo = comboOf(event);
    const onButton = event.target instanceof Element && event.target.closest("button, [role=menu]");
    if (onButton && ["enter", "tab", "escape"].includes(combo)) {
      return;
    }
    const run = commands[combo];
    if (run && run() !== false) {
      event.preventDefault();
    }
  }

  function copy(event: ClipboardEvent) {
    const canvas = state.chosen();
    if (isTyping(event.target) || canvas.nodes.length === 0) {
      return false;
    }
    event.preventDefault();
    event.clipboardData.setData("text/plain", textOf(canvas));
    return true;
  }

  if (!editable) {
    return { onKeyDown };
  }
  return {
    onKeyDown,
    onCopy: (event: ClipboardEvent) => {
      copy(event);
    },
    onCut: (event: ClipboardEvent) => {
      if (copy(event)) {
        state.remove();
      }
    },
    onPaste: (event: ClipboardEvent) => {
      if (isTyping(event.target)) {
        return;
      }
      event.preventDefault();
      const files = [...event.clipboardData.files];
      if (!actions.addImages(files)) {
        actions.pasteText(event.clipboardData.getData("text/plain"));
      }
    },
  };
}
