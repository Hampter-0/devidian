import { useSyncExternalStore } from "react";
import type { Saver } from "./note-saver.js";
import { useKeepSaved } from "./use-keep-saved.js";

// Keeps a note saved while it is open, also when you leave it.
export function useNoteSaver(saver: Saver, uploading: boolean) {
  const state = useSyncExternalStore(saver.subscribe, saver.getState);
  const edited = useSyncExternalStore(saver.subscribe, saver.isEdited);
  useKeepSaved(saver, uploading);
  return { state, edited };
}
