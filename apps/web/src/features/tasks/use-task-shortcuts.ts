import type { Task } from "@devidian/shared";
import { useEffect, useRef } from "react";
import type { TaskListContextValue } from "./task-list-context.js";

function shortcutsFor(task: Task, context: TaskListContextValue, addSubtask: () => void) {
  const { actions, dialogs } = context;
  const always: Record<string, () => void> = {
    c: () => void actions.toggle(task),
    h: () => void actions.toggleLike(task),
    "shift+f": () => void actions.followUp(task),
    "shift+d": () => {
      dialogs.show("merge", task);
    },
    backspace: () => void actions.remove(task),
  };
  if (task.parentId) {
    return always;
  }
  return {
    ...always,
    s: addSubtask,
    p: () => {
      dialogs.show("add-project", task);
    },
  };
}

function nameOf(event: KeyboardEvent) {
  const key = event.key.toLowerCase();
  if (event.shiftKey) {
    return `shift+${key}`;
  }
  return key;
}

// Keys for the open task, pressed while Tab is held down.
export function useTaskShortcuts(
  task: Task,
  context: TaskListContextValue,
  addSubtask: () => void,
) {
  const run = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    run.current = (event) => {
      const shortcuts: Record<string, () => void> = shortcutsFor(task, context, addSubtask);
      const action = shortcuts[nameOf(event)];
      if (action) {
        event.preventDefault();
        event.stopPropagation();
        action();
      }
    };
  });

  useEffect(() => {
    let tabHeld = false;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Tab") {
        tabHeld = true;
        return;
      }
      if (tabHeld && !event.repeat) {
        run.current(event);
      }
    }
    function release(event: KeyboardEvent) {
      if (event.key === "Tab") {
        tabHeld = false;
      }
    }
    // Switching windows with Alt+Tab never sends the key up.
    function forget() {
      tabHeld = false;
    }
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("keyup", release, true);
    window.addEventListener("blur", forget);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("keyup", release, true);
      window.removeEventListener("blur", forget);
    };
  }, []);
}
