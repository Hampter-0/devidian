import { COMMENT_FILES_MAX } from "@devidian/shared";
import { useState } from "react";
import { useUploads, type UploadedFile } from "./use-uploads.js";

export interface DraftFilesPlace {
  // What the files are added to.
  ownerId: string;
  urlFor: (name: string) => string;
  remove: (id: string) => Promise<void>;
}

// Files that go along with a comment or message someone is still writing.
export function useDraftFiles({ ownerId, urlFor, remove }: DraftFilesPlace) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const { uploads, add } = useUploads(ownerId, urlFor);
  const room = COMMENT_FILES_MAX - files.length - uploads.length;
  return {
    files,
    uploads,
    add: (picked: File[]) => {
      add(picked.slice(0, Math.max(room, 0)), (file) => {
        setFiles((current) => [...current, file]);
      });
    },
    remove: (id: string) => {
      setFiles((current) => current.filter((file) => file.id !== id));
      // The server clears drafts nobody sends, so it doesn't matter when this fails.
      void remove(id).catch(() => undefined);
    },
    clear: () => {
      setFiles([]);
    },
  };
}

export type DraftFiles = ReturnType<typeof useDraftFiles>;
