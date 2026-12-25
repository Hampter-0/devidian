import type { Note, NoteProperty } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { showProblem } from "../../components/ui/toasts.js";
import { ApiError } from "../../lib/api.js";
import { saveProperties } from "./properties.api.js";
import { getNote } from "./vault.api.js";

function isChangedElsewhere(error: unknown) {
  return error instanceof ApiError && error.status === 409;
}

// The properties of a note, saved at every change, one save at a time.
export function useNoteProperties(base: string, note: Note) {
  const router = useRouter();
  const [properties, setProperties] = useState(note.properties);
  const [seen, setSeen] = useState(note.properties);
  const [sending, setSending] = useState(0);
  if (seen !== note.properties && sending === 0) {
    setSeen(note.properties);
    setProperties(note.properties);
  }
  const saved = useRef(note.properties);
  const last = useRef(Promise.resolve());
  useEffect(() => {
    if (sending === 0) {
      saved.current = seen;
    }
  }, [seen, sending]);

  async function send(next: NoteProperty[]) {
    try {
      saved.current = await saveProperties(base, note.id, {
        properties: next,
        before: saved.current,
      });
      await router.invalidate();
    } catch (error) {
      if (!isChangedElsewhere(error)) {
        setProperties(saved.current);
        showProblem("Could not save the property. Try again.");
        return;
      }
      const current = await getNote(base, note.id).catch(() => undefined);
      saved.current = current?.properties ?? saved.current;
      setProperties(saved.current);
      showProblem("Someone else changed the properties. Yours weren't saved.");
    }
  }

  return {
    properties,
    save: (next: NoteProperty[]) => {
      setProperties(next);
      setSending((count) => count + 1);
      last.current = last.current
        .then(() => send(next))
        .finally(() => {
          setSending((count) => count - 1);
        });
    },
  };
}
