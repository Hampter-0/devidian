import {
  allows,
  type AddNoteCommentInput,
  type ChangeNoteCommentInput,
  type NoteComment,
} from "@devidian/shared";
import type { NoteNotices } from "../inbox/note-notices.js";
import type { NoteCommentsRepository, StoredComment } from "./note-comments.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";

type Problem = "not-found" | "forbidden";

export interface NoteCommentsService {
  list: (scope: VaultScope, noteId: string) => Promise<NoteComment[] | Problem>;
  add: (
    scope: VaultScope,
    noteId: string,
    comment: AddNoteCommentInput,
  ) => Promise<NoteComment | Problem>;
  change: (
    scope: VaultScope,
    noteId: string,
    id: string,
    changes: ChangeNoteCommentInput,
  ) => Promise<NoteComment | Problem>;
  remove: (scope: VaultScope, noteId: string, id: string) => Promise<Problem | undefined>;
}

interface NoteCommentsParts {
  vaultOf: FindVault;
  notes: Pick<NotesRepository, "find">;
  comments: NoteCommentsRepository;
  notices: Pick<NoteNotices, "commented" | "mentioned">;
}

export function createNoteCommentsService(parts: NoteCommentsParts): NoteCommentsService {
  const { vaultOf, notes, comments, notices } = parts;

  async function enter(scope: VaultScope, noteId: string) {
    const room = await vaultOf(scope);
    const note = room && (await notes.find(room.vaultId, noteId));
    const level = note && room.levelOf(note);
    if (!level) {
      return undefined;
    }
    const mayWrite = allows(level, "commenter");
    const show = (comment: StoredComment): NoteComment => {
      const mine = comment.author?.id === scope.actor.id;
      return { ...comment, canEdit: mine && mayWrite, canDelete: mine || room.full };
    };
    return { mayWrite, show, ref: { vaultId: room.vaultId, noteId } };
  }

  async function read(
    { show }: { show: (comment: StoredComment) => NoteComment },
    noteId: string,
    id: string,
  ) {
    const comment = await comments.find(noteId, id);
    return (comment && show(comment)) ?? "not-found";
  }

  return {
    list: async (scope, noteId) => {
      const at = await enter(scope, noteId);
      if (!at) {
        return "not-found";
      }
      return (await comments.list(noteId)).map(at.show);
    },
    add: async (scope, noteId, comment) => {
      const at = await enter(scope, noteId);
      if (!at) {
        return "not-found";
      }
      if (!at.mayWrite) {
        return "forbidden";
      }
      if (comment.replyToId) {
        const first = await comments.find(noteId, comment.replyToId);
        if (!first?.spot) {
          return "not-found";
        }
      }
      const id = await comments.add(noteId, scope.actor.id, comment);
      await notices.commented(scope.actor.id, at.ref, id, comment.text);
      return read(at, noteId, id);
    },
    change: async (scope, noteId, id, { text, resolved, spot }) => {
      const at = await enter(scope, noteId);
      const comment = at && (await read(at, noteId, id));
      if (!comment || comment === "not-found") {
        return "not-found";
      }
      if (!at.mayWrite || (text !== undefined && !comment.canEdit)) {
        return "forbidden";
      }
      if ((resolved !== undefined || spot) && !comment.spot) {
        return "not-found";
      }
      if (spot) {
        await comments.place(id, spot);
      }
      if (resolved !== undefined) {
        await comments.resolve(id, resolved);
      }
      if (text !== undefined) {
        await comments.edit(id, text);
        const texts = { before: comment.text, after: text, commentId: id };
        await notices.mentioned(scope.actor.id, at.ref, texts);
      }
      return read(at, noteId, id);
    },
    remove: async (scope, noteId, id) => {
      const at = await enter(scope, noteId);
      const comment = at && (await read(at, noteId, id));
      if (!comment || comment === "not-found") {
        return "not-found";
      }
      if (!comment.canDelete) {
        return "forbidden";
      }
      await comments.remove(id);
      return undefined;
    },
  };
}
