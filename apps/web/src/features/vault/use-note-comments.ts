import type { NoteComment } from "@devidian/shared";
import { useEffect, useState } from "react";
import {
  addNoteComment,
  deleteNoteComment,
  editNoteComment,
  listNoteComments,
} from "./note-comments.api.js";

// What people say about a note; undefined until it is loaded.
export function useNoteComments(base: string, noteId: string) {
  const [comments, setComments] = useState<NoteComment[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listNoteComments(base, noteId)
      .then(setComments)
      .catch(() => {
        setFailed(true);
      });
  }, [base, noteId]);

  async function attempt(action: () => Promise<void>) {
    setFailed(false);
    try {
      await action();
      setComments(await listNoteComments(base, noteId));
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  return {
    comments,
    failed,
    add: (text: string) => attempt(() => addNoteComment(base, noteId, text)),
    edit: (id: string, text: string) => attempt(() => editNoteComment(base, noteId, id, text)),
    remove: (id: string) => attempt(() => deleteNoteComment(base, noteId, id)),
  };
}

export type NoteCommentsState = ReturnType<typeof useNoteComments>;
