import type { NoteMatch } from "@devidian/shared";
import { useEffect, useState } from "react";
import { searchNotes } from "./vault.api.js";

const PAUSE = 200;

interface Found {
  words: string;
  // Undefined when the search failed.
  matches?: NoteMatch[];
}

// The notes with these words in their name or text; undefined while it looks.
export function useNoteSearch(base: string, query: string) {
  const words = query.trim();
  const [found, setFound] = useState<Found>();

  useEffect(() => {
    if (words === "") {
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      searchNotes(base, words).then(
        (matches) => {
          if (current) {
            setFound({ words, matches });
          }
        },
        () => {
          if (current) {
            setFound({ words });
          }
        },
      );
    }, PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [base, words]);

  if (found?.words !== words) {
    return undefined;
  }
  return found;
}
