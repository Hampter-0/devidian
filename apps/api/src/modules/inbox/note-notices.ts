import { mentionedIds } from "@devidian/shared";
import type { MembersRepository } from "../members/members.repository.js";
import { refKey, type VaultAccess, type VaultRef } from "../vault/vault-access.js";
import type { Notify } from "./notifier.js";
import type { RecipientsRepository } from "./recipients.repository.js";

export interface NoteRef {
  vaultId: string;
  noteId: string;
}

interface Texts {
  before: string;
  after: string;
  // The comment, when it isn't the note itself.
  commentId?: string;
}

// Who hears about what happens to a note.
export interface NoteNotices {
  // Runs what shares something, and tells who couldn't open it before.
  shared: (
    actorId: string,
    ref: VaultRef,
    userIds: string[],
    share: () => Promise<void>,
  ) => Promise<void>;
  commented: (actorId: string, ref: NoteRef, commentId: string, text: string) => Promise<void>;
  // Tells the people a text newly names.
  mentioned: (actorId: string, ref: NoteRef, texts: Texts) => Promise<string[]>;
}

interface NoteNoticesParts {
  notify: Notify;
  recipients: Pick<RecipientsRepository, "noteFollowers">;
  members: Pick<MembersRepository, "list">;
  vaultAccess: VaultAccess;
}

function whatIs({ noteId, folderId }: VaultRef) {
  if (noteId) {
    return "note";
  }
  if (folderId) {
    return "folder";
  }
  return "vault";
}

export function createNoteNotices(parts: NoteNoticesParts): NoteNotices {
  const { notify, recipients, members, vaultAccess } = parts;

  async function withoutAccess(ref: VaultRef, userIds: string[]) {
    const seen = await Promise.all(
      userIds.map(async (id) => (await vaultAccess.visible(id, [ref])).has(refKey(ref))),
    );
    return userIds.filter((_, index) => !seen[index]);
  }

  const notices: NoteNotices = {
    shared: async (actorId, ref, userIds, share) => {
      const told = await withoutAccess(ref, [...new Set(userIds)]);
      await share();
      await notify(told, { ...ref, kind: "shared", actorId, text: whatIs(ref) });
    },
    commented: async (actorId, ref, commentId, text) => {
      const named = await notices.mentioned(actorId, ref, { before: "", after: text, commentId });
      const followers = await recipients.noteFollowers(ref.noteId);
      await notify(
        followers.filter((id) => !named.includes(id)),
        { ...ref, folderId: null, kind: "commented", actorId, noteCommentId: commentId },
      );
    },
    mentioned: async (actorId, ref, { before, after, commentId }) => {
      if (before === after || !after.includes("@")) {
        return [];
      }
      const people = await members.list();
      const known = mentionedIds(before, people);
      const named = mentionedIds(after, people).filter((id) => !known.includes(id));
      const event = { ...ref, folderId: null, kind: "mentioned" as const, actorId };
      await notify(named, { ...event, noteCommentId: commentId });
      return named;
    },
  };
  return notices;
}
