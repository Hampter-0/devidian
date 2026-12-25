import type { Note } from "@devidian/shared";
import { useState, useSyncExternalStore } from "react";
import { createCanvasSaver } from "./note-saver.js";
import { useKeepSaved } from "./use-keep-saved.js";

// Keeps the canvas of a note saved, also while only its text is on the screen.
export function useCanvasSaver(base: string, note: Note) {
  const [saver] = useState(() => createCanvasSaver(base, note));
  const state = useSyncExternalStore(saver.subscribe, saver.getState);
  useKeepSaved(saver);
  return { saver, state };
}
