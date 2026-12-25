import type { Note } from "@devidian/shared";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { noteViewSchema, usualView, type NoteView } from "./note-view.js";

// Whether a note shows its text, its canvas or both, which is in the address.
export function useNoteView(note: Note) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const [usual] = useState(() => usualView(note));
  const { data } = noteViewSchema.safeParse(search.view);
  const setView = useCallback(
    (next: NoteView) =>
      navigate({
        to: ".",
        search: (before) => ({ ...before, view: next }),
        hash: true,
        replace: true,
      }),
    [navigate],
  );
  return { view: data ?? usual, setView };
}
