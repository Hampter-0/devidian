import { useEffect } from "react";
import { NOTE_VIEWS, type NoteView } from "./note-view.js";

// Alt 1, 2 and 3 show the note, both, or the canvas.
export function useViewKeys(wide: boolean, onView: (view: NoteView) => unknown) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      const at = ["Digit1", "Digit2", "Digit3"].indexOf(event.code);
      const view = NOTE_VIEWS[at];
      if (!view || !event.altKey || event.ctrlKey || event.shiftKey || (view === "both" && !wide)) {
        return;
      }
      event.preventDefault();
      onView(view);
    }
    window.addEventListener("keydown", handle);
    return () => {
      window.removeEventListener("keydown", handle);
    };
  }, [wide, onView]);
}
