import { CHAT_MESSAGE_MAX, type CreatePollInput, type Person } from "@devidian/shared";
import { useState } from "react";
import { useDraftFiles } from "../../components/ui/files/use-draft-files.js";
import { useRichText } from "../../components/ui/rich-text/use-rich-text.js";
import { chatUploadUrl, deleteChatFile } from "./chat.api.js";

export interface WrittenMessage {
  text: string;
  fileIds: string[];
  poll?: CreatePollInput;
}

export interface ComposerOptions {
  roomId: string;
  label: string;
  placeholder: string;
  people: Person[];
  initial: string;
  autoFocus: boolean;
  // Files or a poll it already has, so its text can be empty.
  hasFiles: boolean;
  // Resolves with whether it was saved.
  onSave: (message: WrittenMessage) => Promise<boolean>;
}

// A message someone is writing, with the files that go along.
export function useComposer(options: ComposerOptions) {
  const { roomId, label, placeholder, people, initial, autoFocus, hasFiles, onSave } = options;
  const files = useDraftFiles({
    ownerId: roomId,
    urlFor: (name) => chatUploadUrl(roomId, name),
    remove: deleteChatFile,
  });
  const state = useRichText({
    label,
    placeholder,
    focusedPlaceholder: placeholder,
    initial,
    people,
    autoFocus,
    files: { onImages: files.add, onFiles: files.add, onOpenFile: () => undefined },
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { editor, text } = state;
  const uploading = files.uploads.some(({ error }) => !error);
  const empty = text.trim() === "" && files.files.length === 0 && !hasFiles;
  const tooLong = text.length > CHAT_MESSAGE_MAX;
  const blocked = busy || uploading || empty || tooLong;

  return {
    state,
    files,
    tooLong,
    blocked,
    failed,
    save: async () => {
      if (blocked) {
        return false;
      }
      setBusy(true);
      const saved = await onSave({
        text: text.trim(),
        fileIds: files.files.map(({ id }) => id),
      });
      setBusy(false);
      setFailed(!saved);
      if (saved) {
        editor.commands.clearContent(true);
        files.clear();
      }
      return saved;
    },
  };
}
