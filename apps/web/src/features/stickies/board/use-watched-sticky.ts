import type { StickyNote } from "@devidian/shared";
import { useWatchedAssistant } from "../../../lib/live/use-watched-assistant.js";
import { useWhenFree } from "../../../lib/live/use-when-free.js";

// Keeps the note an assistant added or changed last in view.
export function useWatchedSticky(
  place: string,
  notes: StickyNote[],
  onShow: (note: StickyNote) => void,
) {
  const work = useWatchedAssistant(place)?.work;
  let note: StickyNote | undefined;
  if (work && "board" in work) {
    note = notes.find(({ id }) => id === work.sticky);
  }
  let key: string | undefined;
  if (note) {
    key = `${note.id} ${String(note.x)} ${String(note.y)}`;
  }
  useWhenFree(key, () => {
    if (note) {
      onShow(note);
    }
  });
}
