import type {
  AddNoteCommentInput,
  ChangeNoteCommentInput,
  CommentSpot,
  NoteComment,
} from "@devidian/shared";
import { useEffect, useState } from "react";
import { useLiveChanges } from "../../lib/live/use-live-changes.js";
import {
  addNoteComment,
  changeNoteComment,
  deleteNoteComment,
  listNoteComments,
} from "./note-comments.api.js";

// What people say about a note and what is drawn in it; undefined until it is loaded.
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

  useLiveChanges(`note:${noteId}`, () => {
    listNoteComments(base, noteId)
      .then(setComments)
      .catch(() => undefined);
  });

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

  const add = (comment: AddNoteCommentInput) =>
    attempt(() => addNoteComment(base, noteId, comment));
  const change = (id: string, changes: ChangeNoteCommentInput) =>
    attempt(() => changeNoteComment(base, noteId, id, changes));

  return {
    comments,
    failed,
    add: (text: string) => add({ text }),
    addAt: (spot: CommentSpot, text: string) => add({ text, spot }),
    reply: (replyToId: string, text: string) => add({ text, replyToId }),
    edit: (id: string, text: string) => change(id, { text }),
    resolve: (id: string, resolved: boolean) => change(id, { resolved }),
    place: (id: string, spot: CommentSpot) => change(id, { spot }),
    remove: (id: string) => attempt(() => deleteNoteComment(base, noteId, id)),
  };
}

export type NoteCommentsState = ReturnType<typeof useNoteComments>;
