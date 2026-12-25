import type { KeyboardEvent } from "react";
import type { BoardState } from "./use-board.js";
import type { BoardActions } from "./use-board-actions.js";

// What the keyboard does while nobody is typing.
export function handleBoardKey(event: KeyboardEvent, state: BoardState, actions: BoardActions) {
  const { target, key } = event;
  if (target instanceof HTMLElement && target.closest("input, textarea")) {
    return;
  }
  const [only, ...others] = actions.chosen;
  if (key === "Delete" || key === "Backspace") {
    event.preventDefault();
    actions.remove();
    return;
  }
  const onButton = target instanceof HTMLElement && target.closest("button, a");
  if (key === "Enter" && only && others.length === 0 && !onButton) {
    event.preventDefault();
    actions.edit(only.id);
    return;
  }
  if (!event.ctrlKey && !event.metaKey) {
    return;
  }
  let name = key.toLowerCase();
  if (event.shiftKey) {
    name = `shift+${name}`;
  }
  const shortcuts: Partial<Record<string, () => void>> = {
    z: state.undo,
    "shift+z": state.redo,
    y: state.redo,
    a: actions.selectAll,
    d: actions.duplicate,
  };
  const run = shortcuts[name];
  if (run) {
    event.preventDefault();
    run();
  }
}
