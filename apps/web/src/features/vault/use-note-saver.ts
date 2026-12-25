import type { Note } from "@devidian/shared";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createNoteSaver } from "./note-saver.js";
import { useKeepSaved } from "./use-keep-saved.js";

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

  useKeepSaved(saver, uploading);
  return { saver, state, edited };
}
