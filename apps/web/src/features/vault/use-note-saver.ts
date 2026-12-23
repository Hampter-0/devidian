import type { Note } from "@devidian/shared";
import { useBlocker } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createNoteSaver } from "./note-saver.js";

// Keeps a note saved while it is open, also when you leave it.
export function useNoteSaver(base: string, note: Note, text: string, uploading: boolean) {
  const [saver] = useState(() => createNoteSaver(base, note));
  const state = useSyncExternalStore(saver.subscribe, saver.getState);
  const [first] = useState(text);
  const [edited, setEdited] = useState(false);
  if (!edited && text !== first) {
    setEdited(true);
  }

  useEffect(() => {
    if (edited) {
      saver.change(text);
    }
  }, [saver, edited, text]);

  useBlocker({
    shouldBlockFn: async () => {
      if (uploading && !window.confirm("Files are still uploading. Leave this note anyway?")) {
        return true;
      }
      if (await saver.flush()) {
        return false;
      }
      return !window.confirm("This note isn't saved. Leave it anyway?");
    },
    enableBeforeUnload: () => uploading || saver.isDirty(),
  });

  useEffect(() => {
    function saveWhenHidden() {
      if (document.visibilityState === "hidden") {
        void saver.flush();
      }
    }
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [saver]);

  return { saver, state, edited };
}
