import { useWatchedAssistant } from "../../lib/live/use-watched-assistant.js";
import { useWhenFree } from "../../lib/live/use-when-free.js";
import type { NoteView } from "./note-view.js";

// Shows the side of the note an assistant works on, when it isn't on the screen yet.
export function useWatchedView(noteId: string, view: NoteView, setView: (view: NoteView) => void) {
  const watched = useWatchedAssistant(`note:${noteId}`);
  const work = watched?.work;
  let side: "note" | "canvas" | undefined;
  if (work && "note" in work) {
    side = work.view;
  }
  useWhenFree(side && `${String(watched?.id)} ${side}`, () => {
    if (side && view !== "both" && view !== side) {
      setView(side);
    }
  });
}
